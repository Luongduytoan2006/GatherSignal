# Kiến trúc GatherSignal

## Đường đi của một thao tác

```text
Lịch, sự kiện và hồ sơ trên React (Vite, cổng 4300)
  ↓ /api trên cùng origin, Vite chuyển tiếp cục bộ
NestJS (cổng 4301)
  ↓ route, đối chiếu phiên và quyền, quy tắc điểm
SQLite cục bộ
```

Frontend hiển thị dữ liệu do backend trả về. SQLite lưu hồ sơ, lượt đăng ký, mốc và lần tham dự. Backend dùng đơn vị một phần mười để tính điểm chính xác rồi chuyển số về thang điểm hiển thị.

## Đăng ký và check-in

| Nguồn | Thao tác và trạng thái |
| --- | --- |
| CLB A | Host xem trước CSV rồi xác nhận nhập. Backend giới hạn theo vai trò, kiểm tra trạng thái và ghi kết quả nhập vào SQLite trong một giao dịch. |
| CLB B | Người dùng gửi hoặc hủy đăng ký của chính phiên hiện tại. Backend xác định danh tính từ phiên. |
| Điểm nhiệt | Cộng các điểm đã chốt từ đăng ký xác nhận đang có hiệu lực. Hủy loại giá trị đóng góp tương ứng. |
| Điểm cá nhân | Mốc hiện tại cộng 0,1 cho mỗi sự kiện check-in lần đầu, tối đa 0,9 phần tham dự. Check-in giữ nguyên điểm đã chốt của chính đăng ký. |

Các mốc demo và chứng nhận devnet có trạng thái khác nhau. Dữ liệu cá nhân từ CSV nhập chỉ dùng để xử lý đăng ký. Backend kiểm soát dữ liệu đưa ra trang công khai. Luồng chuyển vai và phiên demo phục vụ máy cục bộ.

## Bề mặt tích hợp

- Luma đi qua tệp CSV. Xem trước giúp Host đối chiếu đầu vào trước khi ghi.
- Form của CLB B chạy trong demo và dùng chung dữ liệu hồ sơ.
- Xác minh devnet đi qua module `backend/chain` và cấu hình bên cấp, chủ thể theo môi trường.
- Gợi ý sự kiện lấy dữ kiện công khai từ backend và trả liên kết sự kiện cùng lý do.

Đối chiếu cách dùng trong [runbook](runbook.md) và phạm vi đã chạy trong [QA](qa.md).
