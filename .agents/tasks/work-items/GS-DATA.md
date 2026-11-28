# GS-DATA · Dữ liệu cộng đồng mẫu
GS-MVP · Backend/điều phối · Review bởi điều phối.
## Outcome và acceptance
Lịch và hồ sơ đọc SQLite thật, có nhiều sự kiện, người, đăng ký và check-in, ảnh chụp localhost có số liệu đối chiếu. Seed chạy hai lần giữ nguyên số liệu, dữ liệu ban đầu được bảo toàn.
## Contract và plan
A/B hiện là metadata trong mã, cần chuyển sang bảng sự kiện. Giữ phạm vi quyền của host A; form trỏ đúng sự kiện. Seed chỉ thêm bản ghi mẫu có namespace cố định, ghi một giao dịch, email giả lập, không tạo ví hay claim. Xác minh counts, hot sum và bonus, build, E2E và ảnh màn hình.
## Log
Đã đối chiếu frontend, community.state, schema và nguồn credential. Không liên hệ người dùng thật hoặc ghi lên blockchain.

## Bằng chứng
SQLite trên máy có 16 sự kiện, 48 hồ sơ công khai, 307 lượt đăng ký bao gồm 274 đã duyệt, 17 đang chờ, 16 đã hủy, 59 check-in. Chạy seed lần 2 trả alreadySeeded=true. /api/state có cùng số public; chưa có ví hoặc chứng nhận devnet ở DB này. 17 test backend đạt, E2E Chrome đạt, build frontend đạt, 9 test SAS và simulation LiteSVM đạt. Bộ 9 ảnh ở docs/evidence/showcase. Tám ảnh chụp SQLite đang phục vụ, ảnh ví ký chụp từ E2E cô lập.
