# GS-DOC — Hướng dẫn và pitch

Initiative GS-MVP. Owner Tài liệu. Reviewer Điều phối MVP.

## Outcome và phạm vi

Người trình diễn có hướng dẫn khởi động, kịch bản, slide PDF tiếng Việt và đường dẫn đến bằng chứng hiện có.

## Acceptance

- [x] Có lệnh chạy, luồng hoạt động và ranh giới tích hợp.
- [x] Slide ngang cập nhật Demo A tới 57, B tới 55,1 và ghi nguồn dữ liệu demo.
- [x] Áp dụng đủ năm mục của AGENTS.md mẫu và có đường dẫn roadmap, board, workflow, work item.

## Bảo mật và dữ liệu

Chỉ dùng dữ liệu seed trong deck. Kiểm tra tài liệu và artifact để giữ credential và email cá nhân ra ngoài. File tham chiếu là đầu vào đọc. Hành động trong phạm vi ghi tài liệu cục bộ.

## Plan và kiểm chứng

Đọc nguồn mẫu, đặt quy trình dự án tối giản, chốt contract từ frontend/backend, viết runbook rồi render, trích xuất và kiểm tra các trang PDF.

## Log

- 2026-11-28 · in-progress · Đối chiếu AGENTS.md và Delivery của GDGoC Management cùng mẫu dự án ai-shared. Pitch tham chiếu là bản phác thảo chín trang.
- 2026-11-28 · in-progress → review · Đã viết README, runbook và kiến trúc. Đã render 8 slide ngang, xem toàn bộ trang và đối chiếu số liệu trích xuất. Chờ reviewer và kết quả tích hợp để khóa hướng dẫn chạy.

- 2026-11-28 · review → done (localhost) · Điều phối đối chiếu bằng chứng tại [QA](../../../docs/qa.md). Phát hành giao dịch devnet thực tế theo dõi riêng.

- Mở lại phần demo · Bổ sung ảnh thao tác trên dữ liệu cô lập, kiểm tra số điểm qua Chrome, render lại toàn bộ PDF và cập nhật liên kết README.
- Hoàn thành phần demo · Chạy lại E2E Chrome trên SQLite cô lập, kiểm tra 2 → 57, An 55,1 và B về 0 sau hủy. Ảnh từ luồng này được đưa vào trang 9–17. So khớp văn bản 8 trang đầu, render đủ 17 trang ngang và xem lại 9 trang mới. Ví ký bằng khóa tạm và tìm kiếm ở chế độ cục bộ.
