# GS-README · Onboarding và kiểm tra slide

Owner Tài liệu · Reviewer Điều phối MVP · Initiative GS-MVP.

## Mục tiêu và kiểm tra
README giúp người mới giải thích công dụng của điểm, chạy từ một checkout sạch, nạp showcase, tìm đúng module và chọn bài test. Đối chiếu cây thư mục với Git, liên kết với tệp thật và PDF với bản đã nộp.

## Phạm vi và dữ liệu
Chỉ cập nhật tài liệu hướng dẫn. Kiểm tra chạy trên bản sao với SQLite tạm. Các ví dụ dùng dữ liệu giả lập, giữ cấu hình và quyền truy cập hiện tại.

## Log
Đã đọc README, runbook, source, scripts, AGENTS.md và work item GS-DOC. README ban đầu có quickstart nhưng thiếu cấu trúc codebase và hướng dẫn đóng góp.

## Bằng chứng nghiệm thu
Trên bản sao riêng từ commit 26da6f4, cài bằng npm ci cho cả FE và BE, build FE thành công, bài Chrome end-to-end đạt và acceptance HTTP xác nhận 2 → 57, B nhận 55,1 rồi hủy về 0. API mở trên cổng kiểm tra riêng, DB mới có 2 sự kiện. Sau seed ghi nhận 16 sự kiện, 48 hồ sơ công khai, 274 lượt đã duyệt và 59 check-in; chạy lần hai trả alreadySeeded. Đã kiểm tra liên kết cục bộ, anchor và cấu trúc với git ls-files.
PDF thuộc work item GS-DOC đã có trong Git từ commit 8a1c723. Đã render và xem lại cả 8 trang 960 × 540 pt, kiểm chữ và số liệu. Deck dùng nhận diện xanh cũ và kịch bản A/B, README dẫn sang bộ ảnh showcase hiện tại.
