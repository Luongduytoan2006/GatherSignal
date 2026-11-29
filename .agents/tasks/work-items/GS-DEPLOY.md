# GS-DEPLOY · Demo cloud
Owner Điều phối. Reviewer Backend và triển khai.
## Kết quả cần đạt
Link HTTPS phục vụ web và API, tài khoản và đăng ký ghi Postgres, gợi ý GPT-6 Luna có hạn mức.
## Phạm vi và dữ liệu
Dùng biến môi trường riêng, database schema gathersignal. Luồng public tắt chọn admin/host. AI đọc dữ liệu sự kiện công khai, chỉ xếp kết quả có sẵn; giới hạn 10 lượt/ngày cho mỗi tài khoản và tối đa 200 lượt/ngày toàn demo.
## Bằng chứng ban đầu
Vercel CLI đăng nhập. TCP Postgres public kết nối được, user tạo được schema, kết nối SSL trực tiếp chưa được hỗ trợ. Gateway chat trả 403 customer_verification_required trong lần thử.

## Kết quả
- Deploy production Vercel tại https://gathersignal.vercel.app. Web, health và state đều trả HTTP 200. Chrome tạo tài khoản, xác nhận Workshop, tải lại và vẫn nhận 1 đăng ký, 1 hot, hồ sơ 1 điểm. Lượt thử đã hủy.
- Postgres tạo schema riêng, seed hai lần giữ nguyên số liệu. Cổng database hiện không dùng TLS theo kết quả thăm dò và xác nhận tiếp tục của người dùng.
- 22 kiểm thử backend đạt. Đã kiểm tra guest fallback và hạn mức 10/tài khoản, 200/toàn hệ thống theo ngày UTC.
- Vercel AI Gateway có model GPT-6 Luna trong danh sách nhưng inference vẫn trả 403 yêu cầu phương thức thanh toán hợp lệ cho tài khoản gắn với key. Browser xác nhận fallback.
