// Public editorial copy shipped with the demo seeds. Dates, scores, IDs, names
// and organizer-authored text are never sent to a translation provider.
const english = new Map<string, string>([
  ['Workshop chào thành viên mới', 'Welcome Workshop'],
  ['Buổi làm quen dành cho thành viên mới.', 'A welcome session for new members to meet one another.'],
  ['Ngày xây dựng sản phẩm cùng cộng đồng Solana tại Đà Nẵng.', 'Build alongside the Solana community in Đà Nẵng.'],
  ['Workshop thực hành Solana cho người mới tại Đà Nẵng.', 'A hands-on Solana workshop for beginners in Đà Nẵng.'],

  ['Đọc Rust cùng nhau', 'Rust Reading Circle'],
  ['Cùng đọc một chương Rust và viết chương trình đầu tiên cho tài khoản Solana.', 'Read a chapter on Rust together and write your first program for a Solana account.'],
  ['Phòng thử nghiệm ví Solana', 'Solana Wallet Lab'],
  ['Từng nhóm thử luồng kết nối ví, ghi lại điểm vướng và trao đổi bản thiết kế.', 'Test the wallet connection flow in small groups, document the sticking points and compare designs.'],
  ['Một tối dựng indexer', 'Build an Indexer in an Evening'],
  ['Thực hành đọc giao dịch, lưu bản ghi và theo dõi độ trễ đồng bộ.', 'Practice reading transactions, storing records and tracking sync delays.'],
  ['Góp ý giao diện dApp', 'dApp Design Clinic'],
  ['Mang một màn hình dApp đến để cùng thử nghiệm câu chữ và thao tác.', 'Bring a screen from your dApp to test its wording and interactions with other builders.'],
  ['Viết chương trình đầu tiên với Anchor', 'Your First Anchor Program'],
  ['Viết một chương trình lưu lời nhắn rồi kiểm thử trên mạng cục bộ.', 'Write a program that stores a message, then test it on a local network.'],
  ['Xưởng ứng dụng Solana Mobile', 'Solana Mobile App Studio'],
  ['Ghép luồng ký giao dịch vào bản mẫu ứng dụng điện thoại.', 'Add transaction signing to a mobile app prototype.'],
  ['Thử nghiệm thanh toán với Solana Pay', 'Solana Pay Test Lab'],
  ['Dựng quầy hàng mẫu, tạo mã QR và đối chiếu trạng thái đơn thử.', 'Set up a demo checkout, create a QR code and verify the status of a test order.'],
  ['Cà phê dữ liệu on-chain', 'On-chain Data Café'],
  ['Đọc một bảng giao dịch Solana và kể lại câu chuyện phía sau các con số.', 'Explore a table of Solana transactions and explain the story behind the numbers.'],
  ['Thiết kế trải nghiệm ký giao dịch', 'Designing the Transaction Signing Experience'],
  ['Thử hai cách trình bày phí và quyền truy cập trước khi người dùng ký.', 'Compare two ways to show fees and permissions before a user signs.'],
  ['Kết nối giao diện web với ví', 'Connect a Web App to a Wallet'],
  ['Xây màn hình kết nối ví, hiển thị số dư và xử lý khi đổi tài khoản.', 'Build a wallet connection screen, display a balance and handle account changes.'],
  ['Buổi sửa lỗi mã nguồn mở', 'Open-source Bug Fix Meetup'],
  ['Ghép nhóm tái hiện lỗi nhỏ và chuẩn bị bản đóng góp cho công cụ Solana.', 'Pair up to reproduce a small bug and prepare a contribution to a Solana tool.'],
  ['Game jam bên bờ sông Hàn', 'Game Jam on the Hàn River'],
  ['Làm thử một vòng chơi ngắn có vật phẩm trên Solana và chơi thử chéo nhóm.', 'Build a short game loop with items on Solana and try the other teams’ games.'],
  ['Đêm trình diễn sản phẩm Solana', 'Solana Demo Night'],
  ['Các nhóm trình diễn sản phẩm trong năm phút và nhận góp ý từ người tham dự.', 'Teams demo their products in five minutes and get feedback from attendees.'],
  ['Nhìn lại một năm đóng góp', 'A Year of Community Contributions'],
  ['Chia sẻ bài học từ các dự án và chọn chủ đề cho nhóm học đầu năm sau.', 'Share lessons from recent projects and choose a study group topic for the new year.'],

  ['Buổi gặp cộng đồng kết hợp chơi cầu lông tại Green Hill Badminton, Chiang Mai.', 'Play badminton and meet the community at Green Hill Badminton in Chiang Mai.'],
  ['Buổi trực tuyến giới thiệu cơ hội học, xây sản phẩm và tham gia cộng đồng Solana cho sinh viên Việt Nam.', 'An online introduction to learning opportunities, product building and the Solana community for students in Vietnam.'],
  ['Sinh viên trình diễn dự án Solana, chia sẻ sản phẩm và nhận phản hồi tại Demo Day ở Bursa.', 'Students present Solana projects, show their products and get feedback at Demo Day in Bursa.'],
  ['Buổi cà phê kết nối cộng đồng Superteam Thailand tại Bangkok.', 'Meet the Superteam Thailand community over coffee in Bangkok.'],

  ['Hồ sơ hư cấu. Mốc dành cho builder nổi bật trong cộng đồng mô phỏng.', 'Fictional profile. This milestone recognizes a prominent builder in the demo community.'],
  ['Hồ sơ giả lập mốc 55 điểm. Tình huống minh họa: duy trì dự án mã nguồn mở và hướng dẫn nhiều nhóm builder.', 'Example 55-point milestone for maintaining an open-source project and mentoring several builder teams.'],
  ['Hồ sơ giả lập mốc 25 điểm. Tình huống minh họa: tổ chức buổi thực hành và chia sẻ tài liệu cho cộng đồng.', 'Example 25-point milestone for running a workshop and sharing resources with the community.'],
  ['Hồ sơ giả lập mốc 10 điểm. Tình huống minh họa: hoàn thành bản mẫu và trình bày tại buổi gặp nhóm.', 'Example 10-point milestone for finishing a prototype and presenting it at a meetup.'],
  ['Đã đối chiếu chứng nhận SAS mốc 55 với ví Solana của builder.', 'The 55-point SAS attestation was verified against the builder’s Solana wallet.'],
  ['Duyệt mốc 55 để minh họa cách hai CLB dùng chung điểm ảnh hưởng Solana trong bản demo.', 'This 55-point milestone demonstrates how two clubs share a Solana influence score.'],
]);

export function seedCopy(value: string): string {
  return english.get(value) ?? value;
}
