import { isOwnerRequest } from "../../admin-auth";
import { readState, writeState } from "../state-store";
const KEY = "site-info";
const defaults = {
  intro: "Tạo món quà trực tuyến dành riêng cho người bạn thương.",
  contact: "pnn.little@example.com",
  address: "Việt Nam",
  phone: "",
  facebook: "",
  twitter: "",
  socialLinks: "Facebook |\nInstagram |\nTikTok |\nYouTube |",
  links: "Giới thiệu\nHỗ trợ\nLiên hệ",
  landingEyebrow: "MỘT BẤT NGỜ NHỎ, MỘT KỶ NIỆM LỚN",
  landingTitle: "Tạo món quà",
  landingAccent: "chỉ dành riêng cho người thương.",
  landingLead: "Biến lời yêu thương, ảnh kỷ niệm và những điều bí mật thành một trải nghiệm đáng nhớ — chỉ với vài phút chuẩn bị.",
  featureOneTitle: "Cá nhân hóa",
  featureOneText: "Thêm lời nhắn, ảnh, nhạc và kiểu chữ theo câu chuyện của riêng bạn.",
  featureTwoTitle: "Gửi riêng tư",
  featureTwoText: "Mỗi tài khoản có một đường link quà tặng riêng để gửi cho người thương.",
  featureThreeTitle: "Khoảnh khắc bất ngờ",
  featureThreeText: "Không gian chữ 3D, hiệu ứng sao và món quà bí mật chờ được khám phá.",
  brandLogo: "♥",
  brandName: "PNN-LITTLE",
  loginHeadline: "Gửi trọn yêu thương",
  loginAccent: "qua từng khoảnh khắc 3D.",
  loginLead: "Tạo món quà trực tuyến cá nhân hóa dành riêng cho người thương — chọn mẫu, thêm lời chúc, nhạc nền và xuất link gửi ngay chỉ trong 1 phút.",
  loginFeature1Icon: "✨",
  loginFeature1Title: "Mẫu Chữ Bay 3D",
  loginFeature1Text: "Không gian chữ bay lơ lửng, ảnh kỷ niệm và hộp quà bí mật.",
  loginFeature2Icon: "🎄",
  loginFeature2Title: "Mẫu Merry Christmas 3D",
  loginFeature2Text: "Cây thông hạt sáng, pháo hoa, mưa sao băng và dải ngân hà.",
  loginFeature3Icon: "🎵",
  loginFeature3Title: "Nhạc nền & Mã QR riêng",
  loginFeature3Text: "Tự tách nhạc từ video siêu nhẹ và tạo mã QR gửi người thương.",
};
export async function GET() { return Response.json({ info: { ...defaults, ...(await readState<typeof defaults>(KEY) || {}) } }); }
export async function PUT(request: Request) { if (!(await isOwnerRequest(request))) return Response.json({ error: "Unauthorized" }, { status: 401 }); const info = { ...defaults, ...(await request.json()) } as typeof defaults; if (!info.intro?.trim() || !info.contact?.trim()) return Response.json({ error: "Vui lòng nhập đủ nội dung" }, { status: 400 }); const saved = Object.fromEntries(Object.keys(defaults).map((key) => [key, String(info[key as keyof typeof defaults] || "").trim()])); await writeState(KEY, saved); return Response.json({ info: saved }); }
