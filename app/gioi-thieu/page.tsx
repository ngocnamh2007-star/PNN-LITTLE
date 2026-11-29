import Link from "next/link";

export default function GioiThieuPage() {
  return (
    <main className="public-landing" style={{ minHeight: "100vh" }}>
      <div className="landing-stars" />
      <nav className="landing-nav">
        <Link className="landing-brand" href="/">♥ <span>PNN-LITTLE</span></Link>
        <div style={{ display: "flex", gap: "18px", alignItems: "center", fontSize: "14px" }}>
          <Link href="/gioi-thieu" style={{ color: "#ff9ed2" }}>Giới thiệu</Link>
          <Link href="/ho-tro" style={{ color: "rgba(255,255,255,0.8)" }}>Hỗ trợ</Link>
          <Link href="/lien-he" style={{ color: "rgba(255,255,255,0.8)" }}>Liên hệ</Link>
          <Link className="landing-login" href="/admin">Quản lý quà</Link>
        </div>
      </nav>

      <section className="landing-hero" style={{ paddingBottom: "36px" }}>
        <p className="eyebrow">VỀ PNN-LITTLE</p>
        <h1>Món quà trực tuyến<br /><em>mang dấu ấn riêng của bạn.</em></h1>
        <p className="landing-lead">
          PNN-LITTLE giúp bạn biến những lời chúc, kỷ niệm và giai điệu yêu thích thành một trang quà tặng 3D
          sống động chỉ trong vài phút — gửi đi bằng một đường link riêng hoặc mã QR xinh xắn.
        </p>
        <div className="landing-actions">
          <Link className="landing-primary" href="/admin">Tạo món quà ngay <span>→</span></Link>
          <Link className="landing-secondary" href="/christmas">Xem thử Cây thông 3D 🎄</Link>
        </div>
      </section>

      <section className="landing-features">
        <article>
          <span>✨</span>
          <h2>Mẫu Chữ Bay 3D</h2>
          <p>Không gian chữ bay lơ lửng nhiều tầng chiều sâu, kết hợp ảnh kỷ niệm, cảm biến xoay điện thoại và hộp quà bí mật.</p>
        </article>
        <article>
          <span>🎄</span>
          <h2>Mẫu Merry Christmas 3D</h2>
          <p>Cây thông Noel 3D từ hàng chục nghìn hạt ánh sáng, pháo hoa nở rộ, mưa sao băng và chế độ bung thành dải ngân hà.</p>
        </article>
        <article>
          <span>🎁</span>
          <h2>Link riêng &amp; Mã QR</h2>
          <p>Mỗi tài khoản có một link cá nhân hóa và mã QR riêng, tự động đồng bộ lời chúc, nhạc nền và ghi nhận món quà người nhận chọn.</p>
        </article>
      </section>

      <footer className="landing-footer">
        <strong>PNN-LITTLE</strong>
        <span>Tạo món quà trực tuyến dành riêng cho người bạn thương mến.</span>
        <div className="landing-socials">
          <Link href="/">Trang chủ</Link>
          <Link href="/ho-tro">Hỗ trợ</Link>
          <Link href="/lien-he">Liên hệ</Link>
        </div>
      </footer>
    </main>
  );
}
