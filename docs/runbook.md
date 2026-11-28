# Hướng dẫn demo

## Khởi động

Dùng Node.js 24 trở lên. Từ thư mục GatherSignal, chạy `npm --prefix backend ci` và `npm --prefix frontend ci`. Chạy `npm --prefix backend run dev` trong terminal thứ nhất, `npm --prefix frontend run dev` trong terminal thứ hai, rồi mở [lịch demo](http://127.0.0.1:4300).

Backend dùng `backend/data/gathersignal.sqlite` theo mặc định và lưu các lượt đăng ký trên đĩa. Để diễn lại từ đầu, chạy backend ở terminal với biến `GS_DB_PATH` trỏ đến **tệp mới chưa tồn tại**. Cách này giữ bản dữ liệu trước đó.

```powershell
$env:GS_DB_PATH = Join-Path ([IO.Path]::GetTempPath()) ("gathersignal-demo-" + [guid]::NewGuid() + ".sqlite")
npm --prefix backend run dev
```

## Bộ dữ liệu cho phần giới thiệu
Để nạp bộ minh họa vào một SQLite đã được backend khởi tạo, chạy từ thư mục gốc:

```powershell
node backend/scripts/seed-showcase.cjs backend/data/gathersignal.sqlite
```

Lần đầu thêm 14 sự kiện, 45 người và lịch sử đăng ký, check-in. Lần sau giữ nguyên các bản ghi. Dữ liệu là giả lập, các xét mốc trong bộ này có nguồn demo. Để diễn lại kịch bản hot từ 0 bên dưới, dùng đường dẫn database mới như ở trên.

## Kịch bản

| Bước | Thao tác | Kết quả cần thấy |
| --- | --- | --- |
| 1 | Mở lịch từ đầu | Build Day A và Workshop B có hot 0 |
| 2 | Chọn **Host CLB A**. Mở Build Day, dùng **Nhập khách từ Luma**, chọn **Hai khách đầu tiên**, **Xem trước CSV**, rồi **Xác nhận nhập CSV** | Hai đăng ký góp 1 điểm mỗi lượt. Hot A lên 2 |
| 3 | Chuyển sang **Admin GatherSignal**, mở hồ sơ An, chọn **Duyệt mốc demo 55** | An có mốc Solana 55 với trạng thái duyệt nội bộ |
| 4 | Chuyển về Host, nhập mẫu **Thêm builder An** theo cùng trình tự | Hot A lên 57, gồm 55 điểm cố định của An |
| 5 | Host nhập mẫu **Check-in An** | Hồ sơ An lên 55,1. Hot A giữ 57. Nhập lại cùng CSV giữ các số liệu này |
| 6 | Chuyển sang **An**, mở Workshop B và gửi form của CLB B | Hot B lên 55,1. Xem phần đóng góp trong chi tiết sự kiện |
| 7 | Hủy đăng ký Workshop B dưới vai An | Hot B về 0. Hồ sơ An giữ 55,1 và lịch sử check-in A |
| 8 | Dùng mục tìm kiếm và hỏi “Workshop Solana cho người mới ở Đà Nẵng” | Ứng dụng trả gợi ý kèm lý do dựa trên dữ liệu công khai và liên kết mở sự kiện |

## Nguồn dữ liệu

- Trang Host cung cấp ba bản CSV tổng hợp. Khi dùng tệp có thật trên máy, chọn **Tải tệp CSV** để xem trước. Các cột bắt buộc là `email` và `approval_status`; chấp nhận bí danh `Email Address` và `Status`. Các cột bổ sung gồm `name`, `checked_in`, `checked_in_at`, `updated_at`. Ưu tiên chạy các mẫu để quay demo.
- Mô phỏng danh tính chỉ dùng trên loopback. Backend đọc các biến `GS_MEMBER_EMAIL`, `GS_BUILDER_EMAIL`, `GS_FRIEND_EMAIL`, `GS_HOST_EMAIL`, `GS_ADMIN_EMAIL` nếu thiết lập trong `backend/.env.local`. Dùng dữ liệu tổng hợp cho trình chiếu và bản chia sẻ.
- Tìm kiếm cục bộ xếp hạng dữ liệu công khai. Chế độ hiển thị trong kết quả cho biết nguồn câu trả lời.
- Chứng nhận devnet có luồng riêng trên hồ sơ An. Mốc demo trong bước 3 đủ để chạy kịch bản. Xem cấu hình và bằng chứng ở [QA](qa.md).

## Kiểm tra khi thay đổi code

```powershell
npm --prefix backend test
npm --prefix frontend run build
npm --prefix frontend test
```

Xem [QA](qa.md) để đối chiếu môi trường và kết quả.


## Cấu hình ngoài dữ liệu demo

Thêm địa chỉ trang Luma thật cho Build Day vào biến `VITE_LUMA_EVENT_URL` trong `frontend/.env.local` rồi khởi động lại Vite. Host dùng tệp CSV từ đúng sự kiện. Demo chạy trên máy này dùng dữ liệu mẫu cho đến khi có file thật. Các vai trên máy là phiên demo, kể cả khi email cấu hình trùng email thật.

Với Ollama, cài và chạy model trên máy rồi thêm `GS_AI_PROVIDER=ollama`, `GS_AI_BASE_URL=http://127.0.0.1:11434/v1` và `GS_AI_MODEL=qwen3:8b` vào `backend/.env.local`. Khởi động lại API. Backend lọc kết quả theo dữ liệu công khai và nhờ mô hình sắp hạng. Nếu mô hình chưa sẵn sàng, giao diện dùng kết quả tìm kiếm cục bộ.

Chạy `node scripts/acceptance.mjs` từ gốc repo sau khi build backend để kiểm tra toàn bộ chuỗi điểm qua HTTP. Lệnh khởi chạy API trên cổng tự chọn với cơ sở dữ liệu tạm và giữ nguyên dữ liệu trình diễn.
