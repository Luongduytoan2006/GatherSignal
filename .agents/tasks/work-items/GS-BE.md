# GS-BE — Luồng nghiệp vụ và API

Initiative GS-MVP. Owner Backend. Reviewer Điều phối MVP.

## Outcome và phạm vi

Backend phục vụ khám phá hai sự kiện, điểm cá nhân và luồng đăng ký/check-in/hủy demo. Xem [kiến trúc](../../../docs/architecture.md) cho đường đi dữ liệu.

## Acceptance

- [x] Chỉ đăng ký đã xác nhận và còn hiệu lực góp hot.
- [x] Hủy trừ đúng snapshot. Check-in lặp giữ nguyên điểm.
- [x] Một hồ sơ có điểm theo chủ đề xuyên qua hai sự kiện. Bắt đầu demo lại được từ dữ liệu seed.

## Bảo mật và dữ liệu

Dùng hồ sơ seed. Kiểm tra tham số/ID đầu vào, nguồn đăng ký, phạm vi thao tác thay đổi và dữ liệu sau khi từ chối hoặc thao tác lại.

## Plan và kiểm chứng

Đối chiếu [contract và kế hoạch backend](../../../backend/IMPLEMENTATION.md), triển khai logic và seed, rồi chạy build/test và smoke API theo [QA](../../../docs/qa.md).

## Log

- 2026-11-28 · in-progress · Contract và lệnh thực tế sẽ được đối chiếu trước khi đóng.

- 2026-11-28 · review → done (localhost) · Điều phối đối chiếu bằng chứng tại [QA](../../../docs/qa.md). Phát hành giao dịch devnet thực tế theo dõi riêng.
