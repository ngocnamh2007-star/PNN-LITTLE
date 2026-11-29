"use client";

import { FormEvent, useEffect, useState } from "react";

type SiteInfo = {
  intro: string; contact: string; address: string; phone: string; facebook: string; twitter: string; socialLinks: string;
  brandLogo?: string; brandName?: string; loginHeadline?: string; loginAccent?: string; loginLead?: string;
  loginFeature1Icon?: string; loginFeature1Title?: string; loginFeature1Text?: string;
  loginFeature2Icon?: string; loginFeature2Title?: string; loginFeature2Text?: string;
  loginFeature3Icon?: string; loginFeature3Title?: string; loginFeature3Text?: string;
};

export default function AdminLoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [info, setInfo] = useState<SiteInfo>({ intro: "", contact: "", address: "", phone: "", facebook: "", twitter: "", socialLinks: "" });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") setMode("signup");
    if (params.get("locked") === "1") setError("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");
    if (params.get("session") === "revoked") setError("Tài khoản đã bị đăng xuất trên thiết bị này.");
  }, []);
  useEffect(() => { void fetch("/api/site-info").then((r) => r.json()).then((data) => setInfo(data.info)); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch(mode === "signup" ? "/api/admin/signup" : "/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, email, phone, password }) });
    if (response.ok) window.location.href = "/admin";
    else { const payload = (await response.json()) as { error?: string }; setError(payload.error || "Không thể đăng nhập"); setLoading(false); }
  }

  async function sendResetRequest() {
    if (forgotLoading) return;
    setForgotLoading(true);
    setForgotMessage("Đang xử lý yêu cầu…");
    try {
      const response = await fetch("/api/admin/forgot-password", { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ email: forgotEmail.trim() }) });
      const body = await response.text();
      let payload: { message?: string; error?: string } = {};
      try { payload = JSON.parse(body) as { message?: string; error?: string }; } catch { /* Worker/network errors may not return JSON. */ }
      setForgotMessage(payload.message || payload.error || (response.ok ? "Yêu cầu đã được tiếp nhận. Hãy kiểm tra Inbox và Spam." : `Không thể gửi email (mã ${response.status}). Vui lòng thử lại.`));
    } catch {
      setForgotMessage("Không thể kết nối tới máy chủ gửi email. Vui lòng tải lại trang rồi thử lại.");
    } finally {
      setForgotLoading(false);
    }
  }

  async function requestReset(event: FormEvent) {
    event.preventDefault();
    await sendResetRequest();
  }

  return (
    <main className="admin-login-page"><div>
      <div className="login-split">
        <form className="admin-login-card" onSubmit={submit}>
          <div className="login-lock">♥</div><p className="eyebrow">PNN LITTLE</p>
          <h1>{mode === "signup" ? "Tạo tài khoản" : "Trang quản lý"}</h1>
          <p>{mode === "signup" ? "Tạo tài khoản riêng để bảo vệ trang quản lý." : "Đăng nhập để chỉnh sửa món quà."}</p>
          <label><span>{mode === "signup" ? "Họ và tên" : "Email / số điện thoại"}</span><input value={username} autoComplete={mode === "signup" ? "name" : "username"} placeholder={mode === "signup" ? "Nhập họ và tên" : "Nhập email hoặc số điện thoại"} onChange={(event) => setUsername(event.target.value)} required={mode === "signup"} autoFocus /></label>
          {mode === "signup" && <><label><span>Email nhận khôi phục mật khẩu</span><input type="email" value={email} autoComplete="email" placeholder="ban@email.com" onChange={(event) => setEmail(event.target.value)} required /></label><label><span>Số điện thoại</span><input type="tel" value={phone} autoComplete="tel" placeholder="09xxxxxxxx" onChange={(event) => setPhone(event.target.value)} required /></label></>}
          <label><span>Mật khẩu</span><div className="password-input-wrap"><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? "◉" : "◌"}</button></div></label>
          {error && <div className="login-error">{error}</div>}
          <button type="submit" disabled={loading}>{loading ? "Đang xử lý..." : mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}</button>
          {mode === "login" && <div className="login-forgot-row"><button type="button" className="login-switch forgot-password-link" onClick={() => { setForgotOpen(true); setForgotMessage(""); }}>Quên mật khẩu?</button></div>}
          <button type="button" className="login-switch" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "Tạo tài khoản mới" : "Đã có tài khoản? Đăng nhập"}</button>
        </form>

        <section className="login-brand-showcase" aria-label="Giới thiệu PNN-LITTLE">
          <div className="login-brand-badge">
            <div className="login-brand-logo" aria-hidden="true">{info.brandLogo || "♥"}</div>
            <span className="login-brand-name">{info.brandName || "PNN-LITTLE"}</span>
          </div>
          <h2>{info.loginHeadline || "Gửi trọn yêu thương"}<br /><em>{info.loginAccent || "qua từng khoảnh khắc 3D."}</em></h2>
          <p className="login-brand-lead">
            {info.loginLead || info.intro || "Tạo món quà trực tuyến cá nhân hóa dành riêng cho người thương — chọn mẫu, thêm lời chúc, nhạc nền và xuất link gửi ngay chỉ trong 1 phút."}
          </p>
          <div className="login-brand-features">
            <div className="login-brand-feature">
              <span>{info.loginFeature1Icon || "✨"}</span>
              <div>
                <strong>{info.loginFeature1Title || "Mẫu Chữ Bay 3D"}</strong>
                <small>{info.loginFeature1Text || "Không gian chữ bay lơ lửng, ảnh kỷ niệm và hộp quà bí mật."}</small>
              </div>
            </div>
            <div className="login-brand-feature">
              <span>{info.loginFeature2Icon || "🎄"}</span>
              <div>
                <strong>{info.loginFeature2Title || "Mẫu Merry Christmas 3D"}</strong>
                <small>{info.loginFeature2Text || "Cây thông hạt sáng, pháo hoa, mưa sao băng và dải ngân hà."}</small>
              </div>
            </div>
            <div className="login-brand-feature">
              <span>{info.loginFeature3Icon || "🎵"}</span>
              <div>
                <strong>{info.loginFeature3Title || "Nhạc nền & Mã QR riêng"}</strong>
                <small>{info.loginFeature3Text || "Tự tách nhạc từ video siêu nhẹ và tạo mã QR gửi người thương."}</small>
              </div>
            </div>
          </div>
          <div className="login-brand-links">
            <a href="/christmas">Xem thử Cây thông 3D 🎄</a>
            <a href="/gioi-thieu">Giới thiệu</a>
            <a href="/ho-tro">Hỗ trợ</a>
          </div>
        </section>
      </div>
      {forgotOpen && <div className="password-modal-backdrop" onClick={() => setForgotOpen(false)}><section className="admin-panel password-modal" onClick={(event) => event.stopPropagation()}><button type="button" className="password-modal-close" onClick={() => setForgotOpen(false)} aria-label="Đóng">×</button><h2>Quên mật khẩu</h2><p>Nhập email đã đăng ký. Mật khẩu tạm thời gồm 8 ký tự sẽ được gửi tới email này.</p><form onSubmit={requestReset}><label className="admin-field"><span>Email đã đăng ký</span><input type="email" value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} required autoFocus /></label><button className="save-button" type="button" onClick={() => void sendResetRequest()} disabled={forgotLoading}>{forgotLoading ? "Đang gửi..." : "Gửi mật khẩu mới"}</button></form>{forgotMessage && <p className="save-status" aria-live="polite">{forgotMessage}</p>}</section></div>}
      <footer className="login-footer"><strong>PNN-LITTLE</strong><span>{info.intro}</span><span>☎ {info.phone || info.contact}</span><div className="login-socials"><a href="/gioi-thieu">Giới thiệu</a><a href="/ho-tro">Hỗ trợ</a><a href="/lien-he">Liên hệ</a>{(info.socialLinks || `Facebook | ${info.facebook}\nTwitter / X | ${info.twitter}`).split("\n").filter(Boolean).map((line) => { const [name, ...parts] = line.split("|"); const url = parts.join("|").trim(); return <a key={line} href={url || undefined} target="_blank" rel="noreferrer">{name.trim()} ↗</a>; })}</div></footer>
    </div></main>
  );
}
