# GatherSignal

GatherSignal đưa điểm cộng đồng theo chủ đề vào lịch sự kiện. Bản MVP có Build Day từ Luma và một Workshop từ form CLB. Cả hai cùng tra một hồ sơ An, ghi nguồn đăng ký và hiển thị phần điểm đã chốt cho từng sự kiện.

## Chạy demo cục bộ

Cần Node.js 24 trở lên và npm. Từ thư mục gốc, cài hai phần bằng `npm --prefix backend ci` và `npm --prefix frontend ci`. Mở hai terminal và chạy mỗi dòng trong một terminal.

```powershell
npm --prefix backend run dev
npm --prefix frontend run dev
```

Mở [GatherSignal](http://127.0.0.1:4300). Backend chạy ở `127.0.0.1:4301`. Lần chạy đầu tạo cơ sở dữ liệu SQLite demo cục bộ.

- [Hướng dẫn trình diễn](docs/runbook.md) có thứ tự từ nhập CSV tới hủy đăng ký.
- [Slide pitch tiếng Việt](docs/GatherSignal-Pitch-MVP.pdf) gồm 8 slide ngang.
- [Kiến trúc](docs/architecture.md) mô tả điểm, quyền và tích hợp.
- [Cấp và kiểm tra chứng nhận Solana](docs/solana.md) hướng dẫn cài gói SDK riêng cho tính năng devnet.
- [Nhật ký QA](docs/qa.md) ghi kết quả có thể kiểm tra lại.
- [Quy trình và board](.agents/README.md) theo dõi work item.
