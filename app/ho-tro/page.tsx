import Link from "next/link";

const FAQS = [
  {
    q: "1. Làm sao để chọn giữa Mẫu Chữ Bay và Mẫu Merry Christmas?",
    a: "Sau khi đăng nhập vào trang Quản lý món quà (/admin), bạn chỉ cần bấm chọn 1 trong 2 thẻ mẫu ngay phía trên cùng: ✨ Mẫu Chữ Bay hoặc 🎄 Mẫu Merry Christmas. Form nhập nội dung bên dưới sẽ tự đổi theo mẫu bạn chọn.",
  },
  {
    q: "2. Sau khi điền lời chúc xong, làm sao để gửi cho người nhận?",
    a: "Bạn kéo xuống cuối trang Quản lý món quà và bấm nút “Lưu thay đổi”. Hệ thống sẽ tự động tạo đường link quà tặng riêng của bạn cùng nút “Sao chép link” và “Tạo mã QR” để bạn gửi qua Messenger, Zalo hoặc in lên thiệp.",
  },
  {
    q: "3. Cách tương tác với Cây thông Noel 3D trên máy tính & điện thoại?",
    a: "Kéo chuột hoặc chạm vuốt để xoay 360 độ; cuộn chuột hoặc chụm 2 ngón để phóng to/thu nhỏ; chạm vào khoảng trống/cây thông để bung thành dải ngân hà vũ trụ; chạm vào ngôi sao trên đỉnh cây để bắn pháo hoa ước nguyện.",
  },
  {
    q: "4. Tôi có thể dùng nhạc riêng của mình không?",
    a: "Có! Ở mục Nhạc nền trong trang Quản lý món quà, bạn có thể tải lên file MP3/M4A/WAV (tối đa 25 MB). Nếu không tải nhạc riêng, Mẫu Merry Christmas sẽ tự phát nhạc hộp nhạc Giáng Sinh mặc định.",
  },
  {
    q: "5. Làm sao biết người nhận đã chọn món quà nào?",
    a: "Khi người nhận bấm chọn 1 món quà bí mật, lựa chọn đó được lưu trực tiếp lên hệ thống. Bạn chỉ cần mở mục “Kết quả lựa chọn” ở trang /admin để xem ngay.",
  },
];

export default function HoTroPage() {
  return (
    <main className="public-landing" style={{ minHeight: "100vh" }}>
      <div className="landing-stars" />
      <nav className="landing-nav">
        <Link className="landing-brand" href="/">♥ <span>PNN-LITTLE</span></Link>
        <div style={{ display: "flex", gap: "18px", alignItems: "center", fontSize: "14px" }}>
          <Link href="/gioi-thieu" style={{ color: "rgba(255,255,255,0.8)" }}>Giới thiệu</Link>
          <Link href="/ho-tro" style={{ color: "#ff9ed2" }}>Hỗ trợ</Link>
          <Link href="/lien-he" style={{ color: "rgba(255,255,255,0.8)" }}>Liên hệ</Link>
          <Link className="landing-login" href="/admin">Quản lý quà</Link>
        </div>
      </nav>

      <section className="landing-hero" style={{ paddingBottom: "28px" }}>
        <p className="eyebrow">TRUNG TÂM HỖ TRỢ</p>
        <h1>Hướng dẫn sử dụng<br /><em>nhanh chóng &amp; dễ dàng.</em></h1>
        <p className="landing-lead">
          Giải đáp các câu hỏi thường gặp khi thiết lập món quà, xuất link chia sẻ và trải nghiệm hiệu ứng 3D.
        </p>
      </section>

      <section
        style={{
          position: "relative",
          zIndex: 2,
          maxWidth: "880px",
          margin: "0 auto 48px",
          padding: "0 20px",
          display: "grid",
          gap: "14px",
        }}
      >
        {FAQS.map((item) => (
          <article
            key={item.q}
            style={{
              background: "rgba(255, 255, 255, 0.045)",
              border: "1px solid rgba(255, 190, 225, 0.16)",
              borderRadius: "18px",
              padding: "20px 22px",
              backdropFilter: "blur(10px)",
            }}
          >
            <h2 style={{ fontSize: "17px", marginBottom: "8px", color: "#ffd8ec" }}>{item.q}</h2>
            <p style={{ fontSize: "14px", lineHeight: 1.65, color: "rgba(255,255,255,0.82)", margin: 0 }}>{item.a}</p>
          </article>
        ))}

        <div style={{ textAlign: "center", marginTop: "14px" }}>
          <Link className="landing-primary" href="/lien-he">Cần hỗ trợ thêm? Liên hệ ngay <span>→</span></Link>
        </div>
      </section>

      <footer className="landing-footer">
        <strong>PNN-LITTLE</strong>
        <span>Hỗ trợ thiết lập quà tặng trực tuyến 24/7.</span>
        <div className="landing-socials">
          <Link href="/">Trang chủ</Link>
          <Link href="/gioi-thieu">Giới thiệu</Link>
          <Link href="/lien-he">Liên hệ</Link>
        </div>
      </footer>
    </main>
  );
}
