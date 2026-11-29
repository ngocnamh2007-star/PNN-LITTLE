"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SiteInfo = {
  intro: string;
  address: string;
  phone: string;
  contact: string;
  facebook: string;
  twitter: string;
  socialLinks: string;
};

export default function LienHePage() {
  const [info, setInfo] = useState<SiteInfo>({
    intro: "Tạo món quà trực tuyến dành riêng cho người bạn thương mến.",
    address: "Việt Nam",
    phone: "",
    contact: "",
    facebook: "",
    twitter: "",
    socialLinks: "",
  });

  useEffect(() => {
    void fetch("/api/site-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { info?: Partial<SiteInfo> }) => {
        if (data?.info) setInfo((cur) => ({ ...cur, ...data.info }));
      })
      .catch(() => undefined);
  }, []);

  const socials = (info.socialLinks || `Facebook | ${info.facebook}\nTwitter / X | ${info.twitter}`)
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [name, ...parts] = line.split("|");
      return { name: name.trim(), url: parts.join("|").trim() };
    });

  return (
    <main className="public-landing" style={{ minHeight: "100vh" }}>
      <div className="landing-stars" />
      <nav className="landing-nav">
        <Link className="landing-brand" href="/">♥ <span>PNN-LITTLE</span></Link>
        <div style={{ display: "flex", gap: "18px", alignItems: "center", fontSize: "14px" }}>
          <Link href="/gioi-thieu" style={{ color: "rgba(255,255,255,0.8)" }}>Giới thiệu</Link>
          <Link href="/ho-tro" style={{ color: "rgba(255,255,255,0.8)" }}>Hỗ trợ</Link>
          <Link href="/lien-he" style={{ color: "#ff9ed2" }}>Liên hệ</Link>
          <Link className="landing-login" href="/admin">Quản lý quà</Link>
        </div>
      </nav>

      <section className="landing-hero" style={{ paddingBottom: "28px" }}>
        <p className="eyebrow">LIÊN HỆ &amp; CHĂM SÓC KHÁCH HÀNG</p>
        <h1>Kết nối với<br /><em>đội ngũ PNN-LITTLE.</em></h1>
        <p className="landing-lead">{info.intro}</p>
      </section>

      <section className="landing-features" style={{ maxWidth: "960px", margin: "0 auto 48px" }}>
        <article>
          <span>☎</span>
          <h2>Điện thoại hỗ trợ</h2>
          <p>{info.phone ? <a href={`tel:${info.phone}`} style={{ color: "#ffb3dc" }}>{info.phone}</a> : "Đang cập nhật"}</p>
        </article>
        <article>
          <span>✉</span>
          <h2>Email liên hệ</h2>
          <p>{info.contact ? <a href={`mailto:${info.contact}`} style={{ color: "#ffb3dc" }}>{info.contact}</a> : "Đang cập nhật"}</p>
        </article>
        <article>
          <span>📍</span>
          <h2>Địa chỉ &amp; Mạng xã hội</h2>
          <p style={{ marginBottom: "10px" }}>{info.address || "Việt Nam"}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            {socials.map((s) =>
              s.url ? (
                <a
                  key={s.name}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    padding: "5px 12px",
                    borderRadius: "999px",
                    background: "rgba(255, 130, 190, 0.18)",
                    border: "1px solid rgba(255, 170, 215, 0.35)",
                    color: "#fff",
                    fontSize: "13px",
                  }}
                >
                  {s.name} ↗
                </a>
              ) : null
            )}
          </div>
        </article>
      </section>

      <footer className="landing-footer">
        <strong>PNN-LITTLE</strong>
        <span>Luôn sẵn sàng hỗ trợ bạn tạo nên món quà hoàn hảo nhất.</span>
        <div className="landing-socials">
          <Link href="/">Trang chủ</Link>
          <Link href="/gioi-thieu">Giới thiệu</Link>
          <Link href="/ho-tro">Hỗ trợ</Link>
        </div>
      </footer>
    </main>
  );
}
