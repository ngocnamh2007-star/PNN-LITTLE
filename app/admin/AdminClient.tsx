"use client";

import { ChangeEvent, useEffect, useState } from "react";
import {
  ChristmasConfig,
  defaultConfig,
  clearRemoteSelection,
  GiftOption,
  GiftSelection,
  loadRemoteConfig,
  loadRemoteSelection,
  LoveConfig,
  saveConfig,
  saveRemoteConfig,
} from "../site-config";
import QRCode from "qrcode";
import { extractAndCompressToMp3, isVideoFile } from "./video-to-mp3";

function compressPhoto(source: File | string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const temporaryUrl = typeof source === "string" ? source : URL.createObjectURL(source);
    image.onload = () => {
      const maxSide = 820;
      const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      let width = Math.max(1, Math.round(image.naturalWidth * ratio));
      let height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Canvas unavailable"));
        return;
      }
      const drawingContext = context;

      function render(quality: number) {
        canvas.width = width;
        canvas.height = height;
        drawingContext.fillStyle = "#ffffff";
        drawingContext.fillRect(0, 0, width, height);
        drawingContext.drawImage(image, 0, 0, width, height);
        return canvas.toDataURL("image/jpeg", quality);
      }

      let result = render(0.76);
      if (result.length > 240_000) result = render(0.56);
      if (result.length > 240_000) {
        width = Math.round(width * 0.72);
        height = Math.round(height * 0.72);
        result = render(0.52);
      }
      if (typeof source !== "string") URL.revokeObjectURL(temporaryUrl);
      resolve(result);
    };
    image.onerror = () => {
      if (typeof source !== "string") URL.revokeObjectURL(temporaryUrl);
      reject(new Error("Image decode failed"));
    };
    image.src = temporaryUrl;
  });
}

export default function AdminPage() {
  const [config, setConfig] = useState<LoveConfig>(defaultConfig);
  const [newLine, setNewLine] = useState("");
  const [selection, setSelection] = useState<GiftSelection | null>(null);
  const [status, setStatus] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [qrStyle, setQrStyle] = useState<"square" | "heart">("square");
  const [showQr, setShowQr] = useState(false);
  const [qrData, setQrData] = useState("");
  const [qrDownloadData, setQrDownloadData] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPhone, setAccountPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [musicProgress, setMusicProgress] = useState(0);
  const [selectedMusic, setSelectedMusic] = useState<File | null>(null);
  const [musicStatus, setMusicStatus] = useState("");
  const [siteInfo, setSiteInfo] = useState({ intro: "", contact: "", address: "", phone: "", facebook: "", twitter: "", socialLinks: "", links: "" });

  useEffect(() => {
    const updateSelection = () => void loadRemoteSelection().then(setSelection);
    const updateSelectionWhenVisible = () => {
      if (document.visibilityState === "visible") updateSelection();
    };
    void loadRemoteConfig().then(setConfig);
    const updateAccountDetails = () => void fetch("/api/admin/me", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((data: { username?: string; fullName?: string; email?: string; phone?: string; mustChangePassword?: boolean } | null) => { setAccountName(data?.fullName || data?.username || ""); setAccountEmail(data?.email || ""); setAccountPhone(data?.phone || ""); if (data?.mustChangePassword) window.dispatchEvent(new Event("admin-force-password")); });
    updateAccountDetails();
    void fetch("/api/site-info").then((r) => r.json()).then((data: { info: { intro: string; contact: string } }) => setSiteInfo(data.info));
    updateSelection();
    window.addEventListener("storage", updateSelection);
    window.addEventListener("love-selection-updated", updateSelection);
    window.addEventListener("admin-account-updated", updateAccountDetails);
    document.addEventListener("visibilitychange", updateSelectionWhenVisible);
    const selectionPolling = window.setInterval(updateSelectionWhenVisible, 15000);
    const accountPolling = window.setInterval(() => { void fetch("/api/admin/me", { cache: "no-store" }).then(async (response) => { if (response.status === 401) { const data = (await response.json().catch(() => ({}))) as { code?: string }; window.location.href = data.code === "ACCOUNT_LOCKED" ? "/admin/login?locked=1" : "/admin/login?session=revoked"; return; } const data = (await response.json().catch(() => ({}))) as { mustChangePassword?: boolean }; if (data.mustChangePassword) window.dispatchEvent(new Event("admin-force-password")); }); }, 3000);
    return () => {
      window.clearInterval(selectionPolling);
      window.clearInterval(accountPolling);
      window.removeEventListener("storage", updateSelection);
      window.removeEventListener("love-selection-updated", updateSelection);
      window.removeEventListener("admin-account-updated", updateAccountDetails);
      document.removeEventListener("visibilitychange", updateSelectionWhenVisible);
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [settingsOpen]);

  function update<K extends keyof LoveConfig>(key: K, value: LoveConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }));
    setStatus("");
  }

  const isChristmas = config.effectType === "christmas-tree";
  const xmas: ChristmasConfig = config.christmas ?? defaultConfig.christmas!;

  function updateChristmas<K extends keyof ChristmasConfig>(key: K, value: ChristmasConfig[K]) {
    setConfig((current) => ({
      ...current,
      christmas: { ...(current.christmas ?? defaultConfig.christmas!), [key]: value },
    }));
    setStatus("");
  }

  function applyChristmasLanguagePreset(lang: ChristmasConfig["lang"]) {
    const presets: Record<ChristmasConfig["lang"], Omit<ChristmasConfig, "lang" | "theme">> = {
      vi: {
        subtitle: "Nguyện chúc bạn được ánh sáng dịu dàng sưởi ấm · 2026",
        line1: "Gửi người thương",
        line2: "Giáng Sinh An Lành",
        line3: "Nguyện mọi điều tốt đẹp sẽ đến",
        line4: "—— Yêu thương",
        line5: "2026.12.25",
      },
      zh: {
        subtitle: "愿你被温柔的光照亮 · 2026",
        line1: "亲爱的你",
        line2: "圣诞快乐",
        line3: "愿所有的美好都如约而至",
        line4: "—— 爱你的我",
        line5: "2026.12.25",
      },
      en: {
        subtitle: "May you be embraced by gentle light · 2026",
        line1: "Dear You",
        line2: "Merry Christmas",
        line3: "May all good things come to you",
        line4: "—— With Love",
        line5: "2026.12.25",
      },
    };
    setConfig((current) => ({
      ...current,
      christmas: { ...(current.christmas ?? defaultConfig.christmas!), lang, ...presets[lang] },
    }));
    setStatus("");
  }

  function addLine() {
    const line = newLine.trim().toUpperCase();
    if (!line) return;
    update("floatingLines", [...config.floatingLines, line]);
    setNewLine("");
  }

  function changeFont(fontStyle: LoveConfig["fontStyle"]) {
    const nextConfig = { ...config, fontStyle };
    setConfig(nextConfig);
    void saveRemoteConfig(nextConfig)
      .then(() => setStatus("Đã áp dụng phông chữ mới"))
      .catch(() => setStatus("Chưa thể lưu trực tuyến"));
  }

  function removeLine(index: number) {
    update("floatingLines", config.floatingLines.filter((_, itemIndex) => itemIndex !== index));
  }

  function addGift() {
    const gift: GiftOption = {
      id: `gift-${Date.now()}`,
      emoji: "🎁",
      title: "Món quà mới",
      description: "Nhập mô tả cho món quà này.",
    };
    update("gifts", [...config.gifts, gift]);
  }

  function updateGift(index: number, patch: Partial<GiftOption>) {
    const gifts = [...config.gifts];
    gifts[index] = { ...gifts[index], ...patch };
    update("gifts", gifts);
  }

  async function clearSelection() {
    try {
      await clearRemoteSelection();
      setSelection(null);
      setStatus("Đã mở lại lượt chọn quà");
    } catch {
      setStatus("Chưa thể mở lại lượt chọn");
    }
  }

  async function pickPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    const slots = Math.max(0, 8 - config.photos.length);
    if (!slots) {
      setStatus("Bạn đã thêm đủ 8 ảnh.");
      return;
    }
    setStatus("Đang tối ưu ảnh...");
    try {
      const photos = await Promise.all(files.slice(0, slots).map(compressPhoto));
      setConfig((current) => ({ ...current, photos: [...current.photos, ...photos] }));
      setStatus(`Đã tối ưu và thêm ${photos.length} ảnh. Hãy bấm “Lưu thay đổi”.`);
      event.target.value = "";
    } catch {
      setStatus("Có ảnh không đọc được. Bạn hãy thử chọn ảnh khác.");
    }
  }

  async function pickMusic(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    const audioExtensions = /\.(mp3|m4a|aac|wav|ogg|oga|webm|flac)$/i;
    const isVid = isVideoFile(file);
    const isAud = file.type.startsWith("audio/") || audioExtensions.test(file.name);
    if (!isVid && !isAud) {
      setMusicStatus("Tệp đã chọn không phải là âm thanh hoặc video.");
      event.target.value = "";
      return;
    }
    const maxBytes = isVid ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMusicStatus(isVid ? "Video cần nhỏ hơn 100 MB." : "Tệp nhạc cần nhỏ hơn 25 MB.");
      event.target.value = "";
      return;
    }

    const shouldCompress = isVid || (/\.(wav|flac)$/i.test(file.name) && file.size > 3 * 1024 * 1024);
    if (shouldCompress) {
      setUploadingMusic(true);
      setMusicProgress(0);
      setSelectedMusic(null);
      setMusicStatus(`Đang tách và nén âm thanh từ “${file.name}” thành MP3 siêu nhẹ...`);
      try {
        const compressed = await extractAndCompressToMp3(file, (pct) => {
          setMusicProgress(pct);
          setMusicStatus(`Đang tách & nén âm thanh… ${pct}%`);
        });
        const oldMb = (file.size / 1024 / 1024).toFixed(2);
        const newMb = (compressed.size / 1024 / 1024).toFixed(2);
        setSelectedMusic(compressed);
        setMusicStatus(
          `✓ Đã tách & nén thành “${compressed.name}” (${oldMb} MB → ${newMb} MB). Bấm “Tải bài này lên” để lưu.`,
        );
      } catch (error) {
        setMusicStatus(
          error instanceof Error
            ? error.message
            : "Không thể tách âm thanh từ video này. Hãy thử video MP4 khác hoặc file MP3.",
        );
      } finally {
        setUploadingMusic(false);
        event.target.value = "";
      }
      return;
    }

    setSelectedMusic(file);
    setMusicStatus(`Đã chọn “${file.name}”. Bấm “Tải bài này lên” để hoàn tất.`);
  }

  async function uploadMusic() {
    const file = selectedMusic;
    if (!file || uploadingMusic) return;
    setUploadingMusic(true);
    setMusicProgress(0);
    setMusicStatus(`Đang tải “${file.name}” lên, bạn đợi một chút...`);
    try {
      const chunkSize = 700 * 1024;
      const totalChunks = Math.ceil(file.size / chunkSize);
      const uploadId = crypto.randomUUID();
      let uploadedMusic: LoveConfig["music"] = null;

      for (let part = 0; part < totalChunks; part++) {
        const params = new URLSearchParams({
          uploadId,
          part: String(part),
          total: String(totalChunks),
          name: file.name,
          type: file.type || "audio/mpeg",
          size: String(file.size),
        });
        const response = await fetch(`/api/music?${params}`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: file.slice(part * chunkSize, Math.min(file.size, (part + 1) * chunkSize)),
        });
        const responseText = await response.text();
        let payload: {
          music?: LoveConfig["music"];
          error?: string;
        } = {};
        try {
          payload = JSON.parse(responseText) as typeof payload;
        } catch {
          payload = {};
        }
        if (!response.ok) throw new Error(payload.error || `Lỗi ở phần ${part + 1}`);
        if (payload.music) uploadedMusic = payload.music;
        const progress = Math.round(((part + 1) / totalChunks) * 100);
        setMusicProgress(progress);
        setMusicStatus(`Đang tải “${file.name}”… ${progress}%`);
        if (part < totalChunks - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 1100));
        }
      }

      if (!uploadedMusic) throw new Error("Máy chủ chưa hoàn tất bài nhạc");
      const nextConfig = { ...config, music: uploadedMusic };
      setConfig(nextConfig);
      setSelectedMusic(null);
      setMusicStatus(`✓ Đã tải và lưu bài “${file.name}” thành công.`);
    } catch (error) {
      setMusicStatus(
        error instanceof Error && error.message !== "Upload failed"
          ? `Không thể tải nhạc: ${error.message}`
          : "Không thể tải nhạc lên. Hãy kiểm tra tệp nhỏ hơn 25 MB rồi thử lại.",
      );
    } finally {
      setUploadingMusic(false);
    }
  }

  async function removeMusic() {
    setStatus("Đang xóa nhạc...");
    try {
      const response = await fetch("/api/music", { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      const nextConfig = { ...config, music: null };
      setConfig(nextConfig);
      setSelectedMusic(null);
      setMusicStatus("Đã xóa nhạc nền.");
      setStatus("Đã xóa nhạc nền");
    } catch {
      setStatus("Chưa thể xóa nhạc.");
    }
  }

  async function persist() {
    setStatus("Đang tối ưu và lưu ảnh...");
    try {
      const optimizedPhotos = await Promise.all(config.photos.map(compressPhoto));
      const optimizedConfig = { ...config, photos: optimizedPhotos };
      await saveRemoteConfig(optimizedConfig);
      setConfig(optimizedConfig);
      setShareLink(`${window.location.origin}/?account=${encodeURIComponent(accountName)}`);
      setStatus("Đã lưu nội dung thành công — link đã sẵn sàng để gửi");
    } catch {
      setStatus("Không thể lưu ảnh. Hãy xóa một ảnh rồi thử lại.");
    }
  }

  async function updatePassword() {
    if (newPassword !== confirmPassword) {
      setStatus("Mật khẩu xác nhận chưa khớp");
      return;
    }
    const response = await fetch("/api/admin/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus(payload.error || "Không thể đổi mật khẩu");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setStatus("Đã đổi mật khẩu thành công");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  function resetAll() {
    setConfig(defaultConfig);
    saveConfig(defaultConfig);
    setStatus("Đã khôi phục nội dung ban đầu");
  }

  async function createQr() {
    if (!shareLink) return;
    setQrData(await QRCode.toDataURL(shareLink, { width: 640, margin: 4, errorCorrectionLevel: "H", color: { dark: "#e60073", light: "#fff7fc" } }));
    setShowQr(true);
  }

  async function downloadQr(event: React.MouseEvent<HTMLAnchorElement>) {
    const source = qrDownloadData || qrData;
    if (!source || !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
    event.preventDefault();
    try {
      const response = await fetch(source);
      const blob = await response.blob();
      const file = new File([blob], "pnn-little-qr.png", { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "Mã QR PNN-LITTLE", files: [file] });
        setStatus("Đã mở chia sẻ — bạn chọn Lưu hình ảnh để lưu mã QR");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    window.open(source, "_blank", "noopener,noreferrer");
    setStatus("Mã QR đã mở ở tab mới — nhấn giữ ảnh để lưu");
  }

  useEffect(() => {
    if (!qrData) return;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 820;
      const context = canvas.getContext("2d");
      if (!context) return;
      const gradient = context.createLinearGradient(0, 0, 720, 820);
      gradient.addColorStop(0, "#120b18");
      gradient.addColorStop(1, "#3b103a");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 720, 820);
      context.fillStyle = "#ff8fc7";
      context.shadowColor = "#ff2f91";
      context.shadowBlur = 18;
      context.font = "800 32px sans-serif";
      context.textAlign = "center";
      context.fillText("PNN-LITTLE", 360, 72);
      context.shadowBlur = 0;
      const x = 80, y = 140, size = 560;
      if (qrStyle === "heart") {
        context.fillStyle = "#ff4f9f";
        context.beginPath();
        context.moveTo(360, y + 545);
        context.bezierCurveTo(300, y + 485, x - 10, y + 325, x - 10, y + 180);
        context.bezierCurveTo(x - 10, y + 35, x + 155, y - 5, 360, y + 150);
        context.bezierCurveTo(x + size - 155, y - 5, x + size + 10, y + 35, x + size + 10, y + 180);
        context.bezierCurveTo(x + size + 10, y + 325, 420, y + 485, 360, y + 545);
        context.fill();
        context.save();
        context.beginPath();
        context.moveTo(360, y + 545);
        context.bezierCurveTo(300, y + 485, x - 10, y + 325, x - 10, y + 180);
        context.bezierCurveTo(x - 10, y + 35, x + 155, y - 5, 360, y + 150);
        context.bezierCurveTo(x + size - 155, y - 5, x + size + 10, y + 35, x + size + 10, y + 180);
        context.bezierCurveTo(x + size + 10, y + 325, 420, y + 485, 360, y + 545);
        context.clip();
        context.fillStyle = "#151019";
        for (let row = 0; row < 22; row += 1) for (let column = 0; column < 22; column += 1) if ((row * 11 + column * 7) % 5 < 2) context.fillRect(78 + column * 27, 152 + row * 24, 18, 16);
        context.restore();
        context.fillStyle = "#fff7fc";
        context.fillRect(230, 300, 260, 260);
        context.drawImage(image, 230, 300, 260, 260);
      } else {
        context.drawImage(image, x, y, size, size);
      }
      setQrDownloadData(canvas.toDataURL("image/png"));
    };
    image.src = qrData;
  }, [qrData, qrStyle]);

  const accountMethods = [accountEmail, accountPhone].filter(Boolean).join(" và ");

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <p className="eyebrow">A LITTLE LOVE</p>
          <h1>Quản lý món quà</h1>
          <p>Chỉnh nội dung một lần, trang người xem sẽ sử dụng đúng nội dung bạn đã lưu.</p>
          {accountName && <div className="signed-in-as"><p>Xin chào <strong>{accountName}</strong></p>{accountMethods && <p>Đang đăng nhập bằng {accountMethods}</p>}</div>}
        </div>
        <div className="settings-menu-wrap"><button type="button" className="settings-button" aria-label="Cài đặt" onClick={() => setSettingsOpen((value) => !value)}>⚙</button>{settingsOpen && <div className="settings-menu" role="dialog" aria-label="Cài đặt"><div className="settings-menu-header"><strong>Cài đặt</strong><button type="button" className="settings-menu-close" aria-label="Đóng cài đặt" onClick={() => setSettingsOpen(false)}>×</button></div><button type="button" onClick={() => { setSettingsOpen(false); window.dispatchEvent(new Event("admin-open-account-details")); }}>Thông tin tài khoản</button><button type="button" onClick={() => { setSettingsOpen(false); window.dispatchEvent(new Event("admin-open-password")); }}>Đổi mật khẩu</button><button type="button" onClick={() => { setSettingsOpen(false); window.dispatchEvent(new Event("admin-open-sessions")); }}>Lịch sử đăng nhập</button><button type="button" onClick={() => { setSettingsOpen(false); resetAll(); }}>Khôi phục ban đầu</button><button type="button" onClick={() => void logout()}>Đăng xuất</button><button type="button" className="danger-menu-item" onClick={async () => { if (!window.confirm("Xóa tài khoản và toàn bộ dữ liệu của tài khoản này?")) return; const response = await fetch("/api/admin/account", { method: "DELETE" }); if (response.ok) window.location.href = "/admin/login"; }}>Xóa tài khoản</button></div>}</div>
      </header>

      <section
        aria-label="Chọn mẫu quà tặng"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <button
          type="button"
          onClick={() => update("effectType", "love-3d")}
          style={{
            textAlign: "left",
            padding: "18px 20px",
            borderRadius: "18px",
            cursor: "pointer",
            color: "#fff",
            background: !isChristmas
              ? "linear-gradient(135deg, rgba(255, 79, 163, 0.24), rgba(145, 70, 255, 0.22))"
              : "rgba(255, 255, 255, 0.04)",
            border: !isChristmas
              ? "1.5px solid rgba(255, 130, 200, 0.85)"
              : "1px solid rgba(255, 255, 255, 0.12)",
            boxShadow: !isChristmas ? "0 8px 28px rgba(255, 79, 163, 0.2)" : "none",
            transition: "all 0.2s ease",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <strong style={{ fontSize: "16px" }}>✨ Mẫu Chữ Bay</strong>
            {!isChristmas && (
              <span style={{ fontSize: "11px", padding: "3px 10px", borderRadius: "999px", background: "rgba(255, 105, 180, 0.35)" }}>
                Đang chọn
              </span>
            )}
          </div>
          <p style={{ fontSize: "13px", opacity: 0.78, margin: 0, lineHeight: 1.45 }}>
            Không gian chữ 3D bay lơ lửng, ảnh kỷ niệm và hộp quà bí mật.
          </p>
        </button>

        <button
          type="button"
          onClick={() => update("effectType", "christmas-tree")}
          style={{
            textAlign: "left",
            padding: "18px 20px",
            borderRadius: "18px",
            cursor: "pointer",
            color: "#fff",
            background: isChristmas
              ? "linear-gradient(135deg, rgba(255, 79, 163, 0.24), rgba(145, 70, 255, 0.22))"
              : "rgba(255, 255, 255, 0.04)",
            border: isChristmas
              ? "1.5px solid rgba(255, 130, 200, 0.85)"
              : "1px solid rgba(255, 255, 255, 0.12)",
            boxShadow: isChristmas ? "0 8px 28px rgba(255, 79, 163, 0.2)" : "none",
            transition: "all 0.2s ease",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <strong style={{ fontSize: "16px" }}>🎄 Mẫu Merry Christmas</strong>
            {isChristmas && (
              <span style={{ fontSize: "11px", padding: "3px 10px", borderRadius: "999px", background: "rgba(255, 105, 180, 0.35)" }}>
                Đang chọn
              </span>
            )}
          </div>
          <p style={{ fontSize: "13px", opacity: 0.78, margin: 0, lineHeight: 1.45 }}>
            Cây thông Noel hạt sáng 3D, mưa sao băng, pháo hoa &amp; dải ngân hà.
          </p>
        </button>
      </section>

      <div className="admin-grid">
        {isChristmas ? (
          <section className="admin-panel" style={{ gridColumn: "1 / -1" }}>
            <div className="panel-heading">
              <span>01</span>
              <div>
                <h2>Nội dung Mẫu Merry Christmas</h2>
                <p>Điền lời chúc Giáng Sinh bên dưới, sau đó bấm “Lưu thay đổi” để xuất link gửi người nhận.</p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
              <label className="admin-field">
                <span>Ngôn ngữ giao diện</span>
                <select
                  value={xmas.lang}
                  onChange={(event) => applyChristmasLanguagePreset(event.target.value as ChristmasConfig["lang"])}
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="zh">Tiếng Trung (Bản gốc)</option>
                  <option value="en">English</option>
                </select>
              </label>

              <label className="admin-field">
                <span>Tông màu cây thông</span>
                <select
                  value={String(xmas.theme)}
                  onChange={(event) => updateChristmas("theme", Number(event.target.value) as ChristmasConfig["theme"])}
                >
                  <option value="0">🌸 Hồng Tím Lãng Mạn (Mặc định)</option>
                  <option value="1">🌲 Xanh Lục Bảo Cổ Điển</option>
                  <option value="2">❄️ Băng Tuyết Xanh</option>
                  <option value="3">✨ Vàng Hoàng Kim</option>
                </select>
              </label>
            </div>

            <label className="admin-field">
              <span>Phụ đề dưới chữ Merry Christmas</span>
              <input
                value={xmas.subtitle}
                maxLength={80}
                onChange={(event) => updateChristmas("subtitle", event.target.value)}
                placeholder="Nguyện chúc bạn được ánh sáng dịu dàng sưởi ấm · 2026"
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
              <label className="admin-field">
                <span>Dòng 1 (Tên người nhận)</span>
                <input
                  value={xmas.line1}
                  maxLength={50}
                  onChange={(event) => updateChristmas("line1", event.target.value)}
                  placeholder="Ví dụ: Gửi người thương"
                />
              </label>

              <label className="admin-field">
                <span>Dòng 2 (Lời chúc chính)</span>
                <input
                  value={xmas.line2}
                  maxLength={60}
                  onChange={(event) => updateChristmas("line2", event.target.value)}
                  placeholder="Ví dụ: Giáng Sinh An Lành"
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Dòng 3 (Thông điệp yêu thương)</span>
              <input
                value={xmas.line3}
                maxLength={80}
                onChange={(event) => updateChristmas("line3", event.target.value)}
                placeholder="Ví dụ: Nguyện mọi điều tốt đẹp sẽ đến"
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
              <label className="admin-field">
                <span>Dòng 4 (Chữ ký người gửi)</span>
                <input
                  value={xmas.line4}
                  maxLength={40}
                  onChange={(event) => updateChristmas("line4", event.target.value)}
                  placeholder="Ví dụ: —— Yêu thương"
                />
              </label>

              <label className="admin-field">
                <span>Dòng 5 (Ngày tháng)</span>
                <input
                  value={xmas.line5}
                  maxLength={24}
                  onChange={(event) => updateChristmas("line5", event.target.value)}
                  placeholder="Ví dụ: 2026.12.25"
                />
              </label>
            </div>

            <label className="admin-toggle">
              <div>
                <strong>Hiện nút Chọn món quà ở góc dưới</strong>
                <small>Cho phép người nhận bấm chọn 1 món quà bí mật sau khi xem cây thông.</small>
              </div>
              <input
                type="checkbox"
                checked={config.giftsEnabled}
                onChange={(event) => update("giftsEnabled", event.target.checked)}
              />
              <span aria-hidden="true" />
            </label>
          </section>
        ) : (
          <>
        <section className="admin-panel">
          <div className="panel-heading">
            <span>01</span>
            <div><h2>Nội dung chính</h2><p>Tên và lời nhắn xuất hiện ở trung tâm.</p></div>
          </div>
          <label className="admin-field">
            <span>Tên người nhận</span>
            <input
              value={config.recipient}
              maxLength={28}
              onChange={(event) => update("recipient", event.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Thời lượng hiệu ứng trước khi chọn quà</span>
            <div className="duration-input">
              <input
                type="range"
                min="5"
                max="180"
                step="5"
                value={config.durationSeconds}
                onChange={(event) => update("durationSeconds", Number(event.target.value))}
              />
              <strong>{config.durationSeconds} giây</strong>
            </div>
          </label>
          <label className="admin-toggle duration-unlimited"><div><strong>Không giới hạn thời lượng</strong><small>Hiệu ứng chạy liên tục, tự ẩn phần quà và nhạc sẽ lặp lại.</small></div><input type="checkbox" checked={config.durationSeconds <= 0} onChange={(event) => update("durationSeconds", event.target.checked ? 0 : 25)} /><span aria-hidden="true" /></label>
          <div className="admin-toggle-list">
            <label className="admin-toggle">
              <div>
                <strong>Con quay hồi chuyển trên điện thoại</strong>
                <small>Nghiêng điện thoại để điều khiển không gian chữ và ảnh.</small>
              </div>
              <input
                type="checkbox"
                checked={config.gyroscopeEnabled}
                onChange={(event) => update("gyroscopeEnabled", event.target.checked)}
              />
              <span aria-hidden="true" />
            </label>
            <label className="admin-toggle">
              <div>
                <strong>Hiện phần chọn quà</strong>
                <small>Tắt để hiệu ứng kết thúc mà không hiện các món quà.</small>
              </div>
              <input
                type="checkbox"
                checked={config.giftsEnabled}
                onChange={(event) => update("giftsEnabled", event.target.checked)}
              />
              <span aria-hidden="true" />
            </label>
          </div>
          <label className="admin-field">
            <span>Lời muốn nói</span>
            <textarea
              value={config.mainMessage}
              maxLength={80}
              onChange={(event) => update("mainMessage", event.target.value.toUpperCase())}
            />
          </label>
          <label className="admin-field">
            <span>Phong cách chữ bay</span>
            <select
              value={config.fontStyle}
              onChange={(event) => changeFont(event.target.value as LoveConfig["fontStyle"])}
            >
              <option value="handwritten">Viết tay mềm mại</option>
              <option value="elegant">Thanh lịch có chân</option>
              <option value="rounded">Tròn dễ thương</option>
              <option value="modern">Hiện đại rõ nét</option>
              <option value="condensed">Cô đọng điện ảnh</option>
              <option value="dancing">Dancing — chữ ký bay bổng</option>
              <option value="pacifico">Pacifico — retro đáng yêu</option>
              <option value="playfair">Playfair — sang trọng</option>
              <option value="comfortaa">Comfortaa — tròn tối giản</option>
              <option value="bungee">Bungee — đậm cá tính</option>
              <option value="vietnam">Be Vietnam Pro — thuần Việt</option>
              <option value="space">Space Grotesk — công nghệ</option>
              <option value="cormorant">Cormorant — lãng mạn cổ điển</option>
              <option value="saira">Saira — mảnh và cô đọng</option>
            </select>
          </label>
          <div className={`font-preview font-${config.fontStyle}`}>
            {config.floatingLines[0] || config.mainMessage}
          </div>
        </section>

        <section className="admin-panel">
          <div className="panel-heading">
            <span>02</span>
            <div><h2>Câu chữ bay</h2><p>Thêm, sửa hoặc xóa từng câu xuất hiện trong hiệu ứng.</p></div>
          </div>
          <div className="line-list">
            {config.floatingLines.map((line, index) => (
              <div className="line-item" key={`${index}-${line}`}>
                <input
                  aria-label={`Câu chữ ${index + 1}`}
                  value={line}
                  onChange={(event) => {
                    const lines = [...config.floatingLines];
                    lines[index] = event.target.value.toUpperCase();
                    update("floatingLines", lines);
                  }}
                />
                <button type="button" onClick={() => removeLine(index)} aria-label={`Xóa câu ${line}`}>×</button>
              </div>
            ))}
          </div>
          <div className="add-line">
            <input
              value={newLine}
              placeholder="Nhập câu mới..."
              onChange={(event) => setNewLine(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && addLine()}
            />
            <button type="button" onClick={addLine}>+ Thêm câu</button>
          </div>
        </section>

        <section className="admin-panel photos-panel">
          <div className="panel-heading">
            <span>03</span>
            <div><h2>Ảnh kỷ niệm</h2><p>Thêm tối đa 8 ảnh và xóa ảnh không còn sử dụng.</p></div>
          </div>
          <div className="photo-grid">
            {config.photos.map((src, index) => (
              <div className="photo-card" key={`${src.slice(-18)}-${index}`}>
                <img src={src} alt={`Ảnh kỷ niệm ${index + 1}`} />
                <button
                  type="button"
                  onClick={() => update("photos", config.photos.filter((_, photoIndex) => photoIndex !== index))}
                  aria-label={`Xóa ảnh ${index + 1}`}
                >
                  Xóa
                </button>
              </div>
            ))}
            {config.photos.length < 8 && (
              <label className="photo-upload">
                <strong>＋</strong>
                <span>Thêm ảnh</span>
                <input type="file" accept="image/*" multiple onChange={pickPhotos} />
              </label>
            )}
          </div>
        </section>
          </>
        )}

        <section className="admin-panel gifts-panel">
          <div className="panel-heading">
            <span>04</span>
            <div><h2>Các phần quà</h2><p>Nội dung bên dưới chỉ hiện sau khi người nhận chọn; những món còn lại sẽ được ẩn.</p></div>
          </div>
          <div className="gift-editor-list">
            {config.gifts.map((gift, index) => (
              <div className="gift-editor" key={gift.id}>
                <input
                  className="emoji-input"
                  aria-label={`Biểu tượng quà ${index + 1}`}
                  value={gift.emoji}
                  maxLength={4}
                  onChange={(event) => updateGift(index, { emoji: event.target.value })}
                />
                <div>
                  <input
                    aria-label={`Tên quà ${index + 1}`}
                    value={gift.title}
                    onChange={(event) => updateGift(index, { title: event.target.value })}
                  />
                  <textarea
                    aria-label={`Mô tả quà ${index + 1}`}
                    value={gift.description}
                    onChange={(event) => updateGift(index, { description: event.target.value })}
                  />
                </div>
                <button
                  type="button"
                  disabled={config.gifts.length <= 1}
                  onClick={() => update("gifts", config.gifts.filter((_, giftIndex) => giftIndex !== index))}
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
          <button className="add-gift-button" type="button" onClick={addGift}>＋ Thêm phần quà</button>
        </section>

        <section className="admin-panel music-panel">
          <div className="panel-heading">
            <span>05</span>
            <div><h2>Nhạc nền</h2><p>Chọn MP3, M4A, WAV hoặc tải trực tiếp Video (MP4, MOV…) — hệ thống tự tách tiếng &amp; nén siêu nhẹ.</p></div>
          </div>
          {config.music ? (
            <div className="music-current">
              <div className="music-icon">♫</div>
              <div className="music-info">
                <small>ĐANG SỬ DỤNG</small>
                <strong>{config.music.name}</strong>
                <audio src={config.music.url} controls preload="metadata" />
              </div>
              <button type="button" onClick={removeMusic}>Xóa nhạc</button>
            </div>
          ) : (
            <div className="music-empty">Chưa có nhạc nền. Người nhận sẽ nghe tiếng chuông mặc định.</div>
          )}
          <label className={`music-upload ${uploadingMusic ? "is-uploading" : ""}`}>
            <strong>{config.music ? "Chọn bài nhạc / video khác" : "＋ Chọn nhạc hoặc Video từ máy"}</strong>
            <span>MP3, M4A, WAV hoặc Video MP4/MOV (tự động nén thành MP3)</span>
            <input
              type="file"
              accept="audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.webm,.flac,.mp4,.mov,.mkv,.m4v"
              disabled={uploadingMusic}
              onChange={pickMusic}
            />
          </label>
          {selectedMusic && (
            <div className="music-selected">
              <div>
                <small>TỆP ĐÃ CHỌN</small>
                <strong>{selectedMusic.name}</strong>
                <span>{(selectedMusic.size / 1024 / 1024).toFixed(1)} MB</span>
              </div>
              <button type="button" disabled={uploadingMusic} onClick={uploadMusic}>
                {uploadingMusic ? `Đang tải ${musicProgress}%` : "Tải bài này lên"}
              </button>
            </div>
          )}
          {uploadingMusic && (
            <div className="music-progress" aria-hidden="true">
              <span style={{ width: `${musicProgress}%` }} />
            </div>
          )}
          {musicStatus && (
            <p className={`music-status ${uploadingMusic ? "is-loading" : ""}`} aria-live="polite">
              {uploadingMusic && <span className="music-spinner" aria-hidden="true" />}
              {musicStatus}
            </p>
          )}
          <p className="music-note">Nhạc sẽ bắt đầu sau khi người nhận bấm “Mở món quà”.</p>
        </section>

        <section className="admin-panel result-panel">
          <div className="panel-heading">
            <span>06</span>
            <div><h2>Kết quả lựa chọn</h2><p>Xem món quà mà người nhận đã chọn.</p></div>
          </div>
          {selection ? (
            <div className="selection-result">
              <span>{config.gifts.find((gift) => gift.id === selection.giftId)?.emoji || "🎁"}</span>
              <div>
                <small>ĐÃ CHỌN</small>
                <strong>{config.gifts.find((gift) => gift.id === selection.giftId)?.title || "Món quà đã xóa"}</strong>
                <p>{new Date(selection.selectedAt).toLocaleString("vi-VN")}</p>
              </div>
              <button type="button" onClick={clearSelection}>Cho chọn lại</button>
            </div>
          ) : (
            <div className="no-selection">Chưa có lựa chọn nào được gửi.</div>
          )}
        </section>

        <section className="admin-panel security-panel">
          <div className="panel-heading">
            <span>07</span>
            <div><h2>Bảo mật trang quản lý</h2><p>Đổi mật khẩu riêng hoặc đăng xuất khỏi thiết bị này.</p></div>
          </div>
          <div className="password-grid">
            <label className="admin-field">
              <span>Mật khẩu hiện tại</span>
              <div className="password-input-wrap"><input type={showPasswords ? "text" : "password"} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /><button type="button" onClick={() => setShowPasswords((value) => !value)} aria-label={showPasswords ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPasswords ? "◉" : "◌"}</button></div>
            </label>
            <label className="admin-field">
              <span>Mật khẩu mới</span>
              <div className="password-input-wrap"><input type={showPasswords ? "text" : "password"} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><button type="button" onClick={() => setShowPasswords((value) => !value)} aria-label={showPasswords ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPasswords ? "◉" : "◌"}</button></div>
            </label>
            <label className="admin-field">
              <span>Nhập lại mật khẩu mới</span>
              <div className="password-input-wrap"><input type={showPasswords ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /><button type="button" onClick={() => setShowPasswords((value) => !value)} aria-label={showPasswords ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPasswords ? "◉" : "◌"}</button></div>
            </label>
          </div>
          <div className="security-actions">
            <button type="button" onClick={updatePassword}>Đổi mật khẩu</button>
            <button type="button" className="logout-button" onClick={logout}>Đăng xuất</button>
            <button type="button" className="delete-account-button" onClick={async () => { if (!window.confirm("Xóa tài khoản và toàn bộ dữ liệu của tài khoản này?")) return; const response = await fetch("/api/admin/account", { method: "DELETE" }); if (response.ok) window.location.href = "/admin/login"; else setStatus("Không thể xóa tài khoản"); }}>Xóa tài khoản</button>
          </div>
        </section>
      </div>

      <footer className="admin-actions">
        <div>
          {status && <span className="save-status">{status}</span>}
          <button className="save-button" type="button" onClick={persist}>Lưu thay đổi</button>
        </div>
        {shareLink && (
          <div className="share-link">
            <input readOnly value={shareLink} aria-label="Link gửi người nhận" />
            <button type="button" onClick={async () => { await navigator.clipboard?.writeText(shareLink); setStatus("Link đã được sao chép"); }}>Sao chép link</button>
            <button type="button" onClick={() => void createQr()}>Tạo mã QR</button>
            {showQr && qrData && <div className="qr-tools"><div className="qr-card qr-card-square"><strong>PNN-LITTLE</strong><div className="qr-preview qr-preview-composite"><img src={qrDownloadData || qrData} alt="Mã QR PNN-LITTLE" /></div></div><a className="qr-download" href={qrDownloadData || qrData} download="pnn-little-qr.png" onClick={downloadQr}>Tải mã QR</a></div>}
          </div>
        )}
      </footer>
      <footer className="customer-footer"><div><strong>PNN-LITTLE</strong><p>{siteInfo.intro}</p></div><div><b>Liên kết</b>{siteInfo.links.split("\n").filter(Boolean).map((link) => { const label = link.trim(); const lower = label.toLowerCase(); const href = lower.includes("giới thiệu") ? "/gioi-thieu" : lower.includes("hỗ trợ") ? "/ho-tro" : lower.includes("liên hệ") ? "/lien-he" : null; return href ? <a key={link} href={href}>{label}</a> : <span key={link}>{label}</span>; })}</div><div><b>Chăm sóc khách hàng</b>{(siteInfo.socialLinks || `Facebook | ${siteInfo.facebook}\nTwitter / X | ${siteInfo.twitter}`).split("\n").filter(Boolean).map((line) => { const [name, ...urlParts] = line.split("|"); const url = urlParts.join("|").trim(); return <a key={line} href={url || undefined} target="_blank" rel="noreferrer">{name.trim()}{url ? " ↗" : ": Đang cập nhật"}</a>; })}</div><div><b>Liên hệ</b><span>{siteInfo.address}</span><span>{siteInfo.phone && `☎ ${siteInfo.phone}`}</span><span>✉ {siteInfo.contact}</span></div></footer>
    </main>
  );
}
