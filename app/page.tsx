"use client";

import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  defaultConfig,
  GiftSelection,
  loadRemoteConfig,
  loadRemoteSelection,
  LoveConfig,
  saveRemoteSelection,
} from "./site-config";

function playChime() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  [261.63, 329.63, 392, 523.25].forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime + index * 0.16);
    gain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + index * 0.16 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.16 + 1.5);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(ctx.currentTime + index * 0.16);
    oscillator.stop(ctx.currentTime + index * 0.16 + 1.55);
  });
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }

  interface DeviceOrientationEvent {
    requestPermission?: () => Promise<"granted" | "denied">;
  }
}

export default function Home() {
  const [showLanding, setShowLanding] = useState(false);
  const [config, setConfig] = useState<LoveConfig>(defaultConfig);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [phase, setPhase] = useState<"intro" | "loading" | "show" | "finished" | "gift">("intro");
  const [selection, setSelection] = useState<GiftSelection | null>(null);
  const [muted, setMuted] = useState(false);
  const [rotation, setRotation] = useState({ x: -4, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [accountLocked, setAccountLocked] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragPoint = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setShowLanding(!new URLSearchParams(window.location.search).get("account"));
    const account = new URLSearchParams(window.location.search).get("account");
    if (!account) return;
    const checkAccount = () => void fetch(`/api/config?account=${encodeURIComponent(account)}`, { cache: "no-store" }).then((response) => { if (response.status === 423) setAccountLocked(true); });
    checkAccount();
    const accountPolling = window.setInterval(checkAccount, 10000);
    return () => window.clearInterval(accountPolling);
  }, []);

  useEffect(() => {
    const update = () =>
      void loadRemoteConfig()
        .then((next) => setConfig(next))
        .finally(() => setConfigLoaded(true));
    const updateSelection = () => void loadRemoteSelection().then(setSelection);
    update();
    updateSelection();
    window.addEventListener("storage", update);
    window.addEventListener("storage", updateSelection);
    window.addEventListener("love-config-updated", update);
    window.addEventListener("love-selection-updated", updateSelection);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (endingTimer.current) clearTimeout(endingTimer.current);
      window.removeEventListener("storage", update);
      window.removeEventListener("storage", updateSelection);
      window.removeEventListener("love-config-updated", update);
      window.removeEventListener("love-selection-updated", updateSelection);
    };
  }, []);

  useEffect(() => {
    if (phase !== "show") return;
    if (config.durationSeconds <= 0) return;
    endingTimer.current = setTimeout(
      () => setPhase(config.giftsEnabled ? "gift" : "finished"),
      Math.max(5, config.durationSeconds) * 1000,
    );
    return () => {
      if (endingTimer.current) clearTimeout(endingTimer.current);
    };
  }, [phase, config.durationSeconds, config.giftsEnabled]);

  useEffect(() => {
    if (!config.gyroscopeEnabled) setGyroEnabled(false);
  }, [config.gyroscopeEnabled]);

  useEffect(() => {
    if (phase !== "intro" && phase !== "finished" && phase !== "gift") return;
    if (!audio.current) return;
    audio.current.pause();
    audio.current.currentTime = 0;
  }, [phase]);

  useEffect(() => {
    if (!gyroEnabled || phase !== "show") return;
    const moveWithPhone = (event: DeviceOrientationEvent) => {
      if (dragging || event.beta === null || event.gamma === null) return;
      const portraitTilt = Math.max(-35, Math.min(35, event.beta - 45));
      const sideTilt = Math.max(-45, Math.min(45, event.gamma));
      setRotation({
        x: Math.max(-18, Math.min(18, -portraitTilt * 0.32)),
        y: sideTilt * 0.42,
      });
    };
    window.addEventListener("deviceorientation", moveWithPhone, true);
    return () => window.removeEventListener("deviceorientation", moveWithPhone, true);
  }, [gyroEnabled, dragging, phase]);

  const words = useMemo(() => {
    const lines = config.floatingLines.length
      ? config.floatingLines
      : [config.mainMessage];
    return Array.from({ length: 128 }, (_, i) => ({
      id: i,
      text: i % 7 === 0 ? "♥" : lines[i % lines.length],
      left: -8 + ((i * 37 + 7) % 112),
      size: 11 + ((i * 17) % 48),
      delay: -((i * 0.79) % 15),
      duration: 8 + ((i * 0.43) % 9),
      rotate: -12 + ((i * 13) % 25),
      depth: -760 + ((i * 137) % 1240),
      drift: -90 + ((i * 83) % 180),
      tone: i % 6,
    }));
  }, [config]);

  const photoStream = useMemo(
    () =>
      config.photos.length
        ? Array.from({ length: Math.max(10, config.photos.length * 2) }, (_, index) => ({
            src: config.photos[index % config.photos.length],
            id: index,
            left: 4 + ((index * 31) % 84),
            delay: -((index * 2.17) % 18),
            duration: 13 + ((index * 1.3) % 7),
            depth: -520 + ((index * 229) % 940),
            tilt: -13 + ((index * 19) % 27),
          }))
        : [],
    [config.photos],
  );

  async function enableGyroscope() {
    if (
      !config.gyroscopeEnabled ||
      !window.matchMedia("(pointer: coarse)").matches ||
      !("DeviceOrientationEvent" in window)
    ) {
      return;
    }
    try {
      const orientationEvent = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof orientationEvent.requestPermission === "function") {
        const permission = await orientationEvent.requestPermission();
        setGyroEnabled(permission === "granted");
      } else {
        setGyroEnabled(true);
      }
    } catch {
      setGyroEnabled(false);
    }
  }

  function begin() {
    void enableGyroscope();
    if (!muted) {
      if (config.music?.url && audio.current) {
        audio.current.currentTime = 0;
        void audio.current.play().catch(() => playChime());
      } else {
        playChime();
      }
    }
    setPhase("loading");
    timer.current = setTimeout(() => setPhase("show"), 2100);
  }

  function toggleSound() {
    setMuted((current) => {
      const next = !current;
      if (audio.current) {
        audio.current.muted = next;
        if (!next && config.music?.url) void audio.current.play().catch(() => undefined);
      }
      return next;
    });
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragPoint.current = { x: event.clientX, y: event.clientY };
    setDragging(true);
  }

  function moveScene(event: PointerEvent<HTMLElement>) {
    if (!dragging) return;
    const deltaX = event.clientX - dragPoint.current.x;
    const deltaY = event.clientY - dragPoint.current.y;
    dragPoint.current = { x: event.clientX, y: event.clientY };
    setRotation((current) => ({
      x: Math.max(-24, Math.min(24, current.x - deltaY * 0.12)),
      y: current.y + deltaX * 0.16,
    }));
  }

  async function chooseGift(giftId: string) {
    const nextSelection = { giftId, selectedAt: new Date().toISOString() };
    setSelection(nextSelection);
    await saveRemoteSelection(nextSelection);
  }

  if (showLanding) return <PublicLanding />;
  if (accountLocked) return <main className="locked-account-screen"><div className="locked-account-card"><div className="login-lock">♥</div><h1>Tài khoản đã bị khóa</h1><p>Vui lòng liên hệ quản trị viên.</p></div></main>;
  if (!configLoaded) return <main style={{ position: "fixed", inset: 0, background: "#020105" }} />;

  if (config.effectType === "christmas-tree" && phase !== "gift") {
    const xmas = config.christmas ?? defaultConfig.christmas!;
    const params = new URLSearchParams({
      lang: xmas.lang || "vi",
      theme: String(xmas.theme ?? 0),
    });
    if (xmas.subtitle) params.set("subtitle", xmas.subtitle);
    if (xmas.line1 || config.recipient) params.set("line1", xmas.line1 || config.recipient);
    if (xmas.line2 || config.mainMessage) params.set("line2", xmas.line2 || config.mainMessage);
    if (xmas.line3 || config.floatingLines[0]) params.set("line3", xmas.line3 || config.floatingLines[0]);
    if (xmas.line4) params.set("line4", xmas.line4);
    if (xmas.line5) params.set("line5", xmas.line5);
    if (config.music?.url) params.set("musicUrl", config.music.url);

    return (
      <main style={{ position: "fixed", inset: 0, width: "100%", height: "100%", background: "#020105" }}>
        <iframe
          src={`/christmas.html?${params.toString()}`}
          title="Merry Christmas 3D"
          style={{ width: "100%", height: "100%", border: "none", display: "block" }}
          allow="autoplay; fullscreen"
        />
        {config.giftsEnabled && (
          <button
            type="button"
            onClick={() => setPhase("gift")}
            style={{
              position: "fixed",
              bottom: "22px",
              right: "22px",
              zIndex: 40,
              padding: "10px 18px",
              borderRadius: "999px",
              border: "1px solid rgba(255, 190, 225, 0.45)",
              background: "rgba(30, 8, 36, 0.72)",
              backdropFilter: "blur(10px)",
              color: "#fff5fa",
              fontSize: "13px",
              cursor: "pointer",
              boxShadow: "0 4px 20px rgba(255, 105, 180, 0.35)",
            }}
          >
            🎁 Chọn món quà
          </button>
        )}
      </main>
    );
  }

  return (
    <main className={`experience phase-${phase}`}>
      {config.music?.url && (
        <audio
          ref={audio}
          src={config.music.url}
          loop
          preload="metadata"
          muted={muted}
          aria-hidden="true"
        />
      )}
      {phase === "intro" && (
        <section className="intro">
          <div className="aurora" />
          <button
            className="sound"
            type="button"
            aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            onClick={toggleSound}
          >
            {muted ? "♩" : "♪"}
          </button>
          <div className="intro-card viewer-card">
            <p className="eyebrow">A LITTLE SURPRISE FOR</p>
            <h1>{config.recipient}</h1>
            <div className="tiny-heart">♥</div>
            <p className="gift-preview">{config.mainMessage}</p>
            <button className="open-button" type="button" onClick={begin}>
              MỞ MÓN QUÀ <span>→</span>
            </button>
            <p className="hint">Chạm để bắt đầu điều bất ngờ</p>
          </div>
        </section>
      )}

      {phase === "loading" && (
        <section className="loading-screen" aria-live="polite">
          <div className="aurora" />
          <div className="loading-card">
            <div className="loading-heart">♥</div>
            <strong>Đang gom những điều dễ thương...</strong>
            <div className="progress"><span /></div>
            <small>Một chút nữa thôi</small>
          </div>
        </section>
      )}

      {(phase === "show" || phase === "finished") && (
        <section
          className={`love-world ${phase === "finished" ? "is-finished" : ""} ${dragging ? "is-dragging" : ""}`}
          onPointerDown={startDrag}
          onPointerMove={moveScene}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          <div className="vignette" />
          <div className="stars stars-far" />
          <div className="stars stars-near" />
          <div
            className="scene-3d"
            style={{ transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)` }}
          >
            <div className="tunnel-glow" />
            <div className={`word-cloud font-${config.fontStyle}`} aria-hidden="true">
              {words.map((word) => (
                <span
                  key={word.id}
                  className={`${word.text === "♥" ? "floating-heart" : "floating-word"} tone-${word.tone}`}
                  style={{
                    left: `${word.left}%`,
                    fontSize: `${word.size}px`,
                    animationDelay: `${word.delay}s`,
                    animationDuration: `${word.duration}s`,
                    "--word-rotate": `${word.rotate}deg`,
                    "--word-depth": `${word.depth}px`,
                    "--word-drift": `${word.drift}px`,
                  } as React.CSSProperties}
                >
                  {word.text}
                </span>
              ))}
            </div>
            {photoStream.map((photo) => (
              <figure
                className="memory"
                key={`${photo.src.slice(-18)}-${photo.id}`}
                style={{
                  left: `${photo.left}%`,
                  animationDelay: `${photo.delay}s`,
                  animationDuration: `${photo.duration}s`,
                  "--photo-depth": `${photo.depth}px`,
                  "--photo-tilt": `${photo.tilt}deg`,
                } as React.CSSProperties}
              >
                <img src={photo.src} alt="" draggable={false} />
              </figure>
            ))}
          </div>
          <div className="drag-hint">
            {gyroEnabled
              ? "↔ Nghiêng điện thoại để khám phá không gian"
              : "↔ Kéo hoặc vuốt để khám phá không gian"}
          </div>
          <button className="replay" type="button" onClick={() => setPhase("intro")}>
            ← Thoát về trang mở quà
          </button>
          {phase === "finished" && (
            <div className="experience-finished" aria-live="polite">
              <span>♥</span>
              <strong>Điều bất ngờ đã kết thúc</strong>
            </div>
          )}
        </section>
      )}

      {phase === "gift" && (
        <section className="gift-stage">
          <div className="aurora" />
          <div className="gift-modal">
            {!selection ? (
              <>
                <p className="eyebrow">MỘT ĐIỀU CUỐI CÙNG</p>
                <h2>Chọn một món quà nhé</h2>
                <p className="gift-subtitle">Chỉ được chọn một lần, hãy chọn điều bạn thích nhất.</p>
                <div className="gift-options">
                  {config.gifts.map((gift) => (
                    <button type="button" className="gift-option" key={gift.id} onClick={() => chooseGift(gift.id)}>
                      <span>{gift.emoji}</span>
                      <strong>{gift.title}</strong>
                      <small>Chạm để mở món quà</small>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="chosen-gift">
                {(() => {
                  const gift = config.gifts.find((item) => item.id === selection.giftId);
                  return gift ? (
                    <>
                      <p className="eyebrow">BẠN ĐÃ CHỌN</p>
                      <span className="chosen-emoji">{gift.emoji}</span>
                      <h2>{gift.title}</h2>
                      <p>{gift.description}</p>
                      <small>Lựa chọn đã được gửi đến người tặng quà ♥</small>
                    </>
                  ) : (
                    <p>Món quà đã được ghi nhận.</p>
                  );
                })()}
              </div>
            )}
          </div>
          <button className="gift-exit" type="button" onClick={() => setPhase("intro")}>
            ← Thoát về trang mở quà
          </button>
        </section>
      )}
    </main>
  );
}

function PublicLanding() {
  const [info, setInfo] = useState({ intro: "", contact: "", phone: "", socialLinks: "", landingEyebrow: "MỘT BẤT NGỜ NHỎ, MỘT KỶ NIỆM LỚN", landingTitle: "Tạo món quà", landingAccent: "chỉ dành riêng cho người thương.", landingLead: "Biến lời yêu thương, ảnh kỷ niệm và những điều bí mật thành một trải nghiệm đáng nhớ — chỉ với vài phút chuẩn bị.", featureOneTitle: "Cá nhân hóa", featureOneText: "Thêm lời nhắn, ảnh, nhạc và kiểu chữ theo câu chuyện của riêng bạn.", featureTwoTitle: "Gửi riêng tư", featureTwoText: "Mỗi tài khoản có một đường link quà tặng riêng để gửi cho người thương.", featureThreeTitle: "Khoảnh khắc bất ngờ", featureThreeText: "Không gian chữ 3D, hiệu ứng sao và món quà bí mật chờ được khám phá." });
  useEffect(() => { void fetch("/api/site-info").then((r) => r.json()).then((data) => setInfo((current) => ({ ...current, ...data.info }))).catch(() => undefined); }, []);
  return (
    <main className="public-landing">
      <div className="landing-stars" />
      <nav className="landing-nav">
        <a className="landing-brand" href="/">♥ <span>PNN-LITTLE</span></a>
        <a className="landing-login" href="/admin/login">Đăng nhập</a>
      </nav>
      <section className="landing-hero">
        <p className="eyebrow">{info.landingEyebrow}</p>
        <h1>{info.landingTitle}<br /><em>{info.landingAccent}</em></h1>
        <p className="landing-lead">{info.landingLead}</p>
        <div className="landing-actions"><a className="landing-primary" href="/admin/login?mode=signup">Bắt đầu tạo món quà <span>→</span></a><a className="landing-secondary" href="/admin/login">Đăng nhập</a></div>
      </section>
      <section className="landing-features"><article><span>✦</span><h2>{info.featureOneTitle}</h2><p>{info.featureOneText}</p></article><article><span>♡</span><h2>{info.featureTwoTitle}</h2><p>{info.featureTwoText}</p></article><article><span>✧</span><h2>{info.featureThreeTitle}</h2><p>{info.featureThreeText}</p></article></section>
      <footer className="landing-footer"><strong>PNN-LITTLE</strong><span>{info.intro}</span><span>{info.phone || info.contact}</span><div className="landing-socials"><a href="/gioi-thieu">Giới thiệu</a><a href="/ho-tro">Hỗ trợ</a><a href="/lien-he">Liên hệ</a>{info.socialLinks.split("\n").filter(Boolean).map((line) => { const [name, ...parts] = line.split("|"); const url = parts.join("|").trim(); return <a key={line} href={url || undefined} target="_blank" rel="noreferrer">{name.trim()} ↗</a>; })}</div><small>© {new Date().getFullYear()} PNN-LITTLE · Tạo điều dễ thương cho người bạn yêu.</small></footer>
    </main>
  );
}
