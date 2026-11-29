# GS-JOIN · Người mới tạo tài khoản và đăng ký
GS-MVP. Owner Backend và Frontend. Reviewer điều phối.
## Nghiệm thu
Trình duyệt mới tạo tài khoản bắt đầu 1 điểm, tự có phiên, đăng ký Workshop B, giữ trạng thái khi tải lại và đăng nhập lại. Có vai demo và dữ liệu quay riêng trên máy.
## Phạm vi và kế hoạch
Hiện có cookie phiên và đăng ký event nhưng chỉ có chọn persona. Thêm signup/login cho member, dùng lại session và form hiện tại. Kiểm tra từ Chrome, cả trùng email và nhập sai mật khẩu. Chụp hoặc ghi hướng dẫn trên dữ liệu giả.
## Bảo mật
Mật khẩu băm với salt, email mặc định riêng, công khai hồ sơ cần opt-in. Không được nhận quyền hoặc điểm do client gửi. Không chiếm các email seed/CSV, không gửi mail hoặc ghi lên chain. Giao dịch giữ profile, credential, phiên nhất quán. Lượt thử tách DB quay chính.

## Bàn giao local
Backend suite 20/20 trước khi người dùng yêu cầu dừng test. Frontend build đạt. Đã bật FE/BE, chuẩn bị DB quay riêng, tạo bảng tài khoản và hướng dẫn thao tác ở .ask (chỉ local). Toàn luồng Chrome sau thay đổi chưa chạy theo yêu cầu ưu tiên demo.

## Lối vào đăng nhập trên thanh đầu trang
Owner Frontend. Reviewer Điều phối. Khách thấy hai nút Đăng nhập và Tạo tài khoản ở đầu trang. Kiểm thử Chrome đăng nhập bằng email/mật khẩu qua nút mới, gồm mật khẩu sai rồi đúng, giữ đăng ký đã có và không cuộn ngang trên mobile. Dùng lại phiên và form hiện tại, không đổi dữ liệu hoặc quyền.

Bằng chứng trước push: build frontend thành công và 2/2 kiểm thử Chrome đạt. Luồng mở Đăng nhập từ đầu trang đã xác minh sai mật khẩu, thử lại thành công rồi nhìn thấy đăng ký Workshop còn lưu.
