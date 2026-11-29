# GS-LIVE · Trình bày và demo song ngữ

- Initiative GS-MVP · Owner điều phối · Reviewer phụ trách hướng dẫn demo
- Trạng thái done

## Outcome

Người trình bày chiếu PDF tiếng Anh rồi chuyển sang web đang chạy, đổi English/Tiếng Việt và thực hiện đăng ký theo hướng dẫn.

## Contract và plan

Hiện các component React, định dạng ngày/điểm và câu trả lời tìm kiếm dùng tiếng Việt. Thêm lựa chọn EN/VI bằng nút trong header, giữ lựa chọn ở trình duyệt và hỗ trợ liên kết trực tiếp. Dùng bản dịch của giao diện, giữ nguyên tên người, địa điểm và nội dung tự nhập. Hướng dẫn và slide chỉ dùng dữ liệu công khai. Kiểm tra bản build, hồi quy Chrome, chuyển ngôn ngữ và tải lại trên web thực, render từng trang PDF.

## Bảo mật và dữ liệu

Cài đặt ngôn ngữ chỉ nhận en hoặc vi và không chứa định danh. Khách và thành viên đều được chọn. Giữ kiểm tra quyền có sẵn cho mọi thao tác trên sự kiện. Việc đổi ngôn ngữ không ghi cơ sở dữ liệu hoặc gửi lại form. Dùng tài khoản thử cô lập khi chạy kiểm thử.

## Log

Intake → ready → in-progress. Dùng chung luồng API, quyền và cách tính điểm cho cả hai ngôn ngữ.

## Bằng chứng

- Frontend: 3/3 luồng Chrome đạt, gồm lượt dùng ngôn ngữ EN → đăng ký → VI → EN → tải lại. Backend: 23/23 test. GitHub CI build và test đạt cho commit 20ab450.
- Vercel Production báo success. Smoke trên domain thật ở 390 px: tiêu đề EN, đủ bốn trường signup, chuyển sang VI và giữ lựa chọn, tìm workshop với câu tiếng Anh trả kết quả bằng tiếng Anh.
- PDF 7 trang khổ 960 × 540 pt; QR ở trang 6 trỏ tới /?lang=en; ảnh trang 7 trùng từng pixel với ảnh nhóm. Script Anh–Việt gồm bản ngắn và bản tập nói đầy đủ. Bản in ghi chú 3 trang A4 đã render.
- Reviewer hướng dẫn demo đã chạy độc lập luồng mới qua API thử và kiểm tra tên nút, hướng dẫn và hình trang cuối.
