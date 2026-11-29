import { Mp3Encoder } from "@breezystack/lamejs";

export function isVideoFile(file: File): boolean {
  return (
    file.type.startsWith("video/") ||
    /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(file.name)
  );
}

/**
 * Extract the audio track from a video (or large audio) file directly in the browser,
 * downsample to Mono 24kHz, and compress into a tiny 48kbps MP3 File.
 */
export async function extractAndCompressToMp3(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<File> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Trình duyệt không hỗ trợ xử lý âm thanh.");
  }

  onProgress?.(5);
  const arrayBuffer = await file.arrayBuffer();
  onProgress?.(18);

  const audioCtx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await audioCtx.decodeAudioData(arrayBuffer);
  } catch {
    throw new Error("Video này không có âm thanh hoặc định dạng chưa được trình duyệt hỗ trợ.");
  } finally {
    await audioCtx.close().catch(() => undefined);
  }

  onProgress?.(35);

  // Resample to Mono 24kHz for maximum compression (~360 KB / minute at 48kbps)
  const targetSampleRate = 24000;
  const targetLength = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
  const offline = new OfflineAudioContext(1, targetLength, targetSampleRate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);

  const rendered = await offline.startRendering();
  const floatSamples = rendered.getChannelData(0);
  onProgress?.(55);

  // Convert Float32 [-1, 1] -> Int16 PCM
  const pcm = new Int16Array(floatSamples.length);
  for (let i = 0; i < floatSamples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, floatSamples[i]));
    pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const encoder = new Mp3Encoder(1, targetSampleRate, 48);
  const chunkSize = 1152 * 8; // Multiple of MP3 frame size (1152)
  const mp3Chunks: BlobPart[] = [];

  for (let i = 0; i < pcm.length; i += chunkSize) {
    const slice = pcm.subarray(i, i + chunkSize);
    const encoded = encoder.encodeBuffer(slice);
    if (encoded.length > 0) mp3Chunks.push(new Uint8Array(encoded));

    if ((i / chunkSize) % 25 === 0) {
      const pct = 55 + Math.round((i / pcm.length) * 42);
      onProgress?.(Math.min(97, pct));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) mp3Chunks.push(new Uint8Array(flushed));
  onProgress?.(100);

  const mp3Blob = new Blob(mp3Chunks, { type: "audio/mpeg" });
  const baseName = file.name.replace(/\.[^.]+$/, "") || "audio";
  return new File([mp3Blob], `${baseName}.mp3`, { type: "audio/mpeg" });
}
