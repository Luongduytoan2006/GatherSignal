# GS-FE — Giao diện và luồng demo

Initiative GS-MVP. Owner Frontend. Reviewer Điều phối MVP.

## Outcome và phạm vi

Khách xem lịch, hot, lý do gợi ý và điểm của hồ sơ. Người trình diễn thực hiện được các thao tác theo [runbook](../../../docs/runbook.md).

## Acceptance

- [x] Lịch hiển thị hai sự kiện theo nguồn, có khám phá, chi tiết, hồ sơ và lựa chọn giao diện sáng, tối hoặc theo thiết bị.
- [x] Đổi vai qua phiên API. Host xem trước, tải và nhập CSV ở A. Chi tiết hiển thị phần hot đã chốt và phân biệt đăng ký với check-in.
- [x] An gửi form và hủy ở B. Kết quả và lỗi do backend phản hồi được hiển thị.
- [x] Hồ sơ thể hiện mốc demo, lựa chọn duyệt và xác minh theo quyền, cùng luồng ký kết nối ví. Gợi ý mở được sự kiện hoặc hồ sơ liên quan.

## Bảo mật và dữ liệu

Giữ dữ liệu nhạy cảm ngoài payload và UI. Điều kiện hiển thị thao tác là UX. Backend xử lý quyền và tính điểm.

## Plan và kiểm chứng

Chốt contract, nối API client và màn hình, sau đó build và kiểm tra luồng trong trình duyệt theo [QA](../../../docs/qa.md).

## Log

- 2026-11-28 · in-progress · Theo dõi bằng chứng build và smoke sau khi nối backend.

- 2026-11-28 · review → done (localhost) · Điều phối đối chiếu bằng chứng tại [QA](../../../docs/qa.md). Phát hành giao dịch devnet thực tế theo dõi riêng.
