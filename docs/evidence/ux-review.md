# Kiểm chứng giao diện GatherSignal

Ngày 28/11/2026. Chrome 158 trên Windows, chạy qua Playwright, chế độ tiếng Việt. Kiểm tra ở 1440 × 1000 và mô phỏng điện thoại 360 × 800. Giao diện tại `127.0.0.1:4300` gọi backend tại `127.0.0.1:4301` trên bộ dữ liệu demo mới.

| Hạng mục | Cách tái hiện và kết quả |
| --- | --- |
| Lịch và điều hướng | Mở **Khám phá**. Danh sách có hai sự kiện. Lọc **Luma** và **Form CLB** lần lượt còn một sự kiện, **Tất cả** khôi phục cả hai. Chọn ngày 5/12 còn Build Day. Nút **Tháng sau** chuyển tới tháng 1/2027. Mở **Thành viên** thấy ba hồ sơ rồi mở được An. |
| Giao diện và chữ tiếng Việt | Trong **Giao diện**, thử sáng, tối và theo thiết bị. Tải lại trang giữ lựa chọn tối. Chế độ theo thiết bị đổi khi giả lập tùy chọn hệ thống. Chrome dùng Inter cho đủ 13 ký tự hiển thị của tiêu đề **Lịch sự kiện.** |
| Độ tương phản | Đo màu chữ và nền phẳng của chín cặp trong lịch, nhãn nguồn, hàng sự kiện và thẻ tìm kiếm. Tỷ lệ đo được từ 4,73:1 đến 5,56:1 ở chế độ sáng, từ 6,10:1 đến 8,47:1 ở chế độ tối. |
| Bố cục 360 px | Logo, chọn giao diện và vai trò nằm ở hàng đầu, điều hướng ở hàng riêng. Kiểm tra trang lịch, vai admin, chi tiết Workshop, hồ sơ và hộp nhập CSV. Trang và vùng cuộn trong hộp thoại rộng 360 px, các nút và trường nhập nằm trong khung. |
| Bàn phím | Dùng Enter mở Build Day. Focus vào tiêu đề chi tiết, Tab đi tới nút trong hộp thoại, Escape trả focus về nút đã mở. Vòng focus của hàng sự kiện hiển thị phía trong hàng. |
| Tìm sự kiện và hồ sơ | Chọn gợi ý **Workshop Solana cho người mới ở Đà Nẵng** rồi mở Workshop từ kết quả có lý do. Với **An đã đăng ký sự kiện nào?**, mở hồ sơ An từ kết quả. Focus chuyển đến tiêu đề của nội dung mới. **Quay lại** giữ câu hỏi, kết quả và đưa focus về mục vừa mở. |
| Xem trước CSV | Chọn **Host CLB A** → **Solana Build Day** → mẫu **Hai khách đầu tiên** → **Xem trước CSV**. Thấy hai dòng hợp lệ và dự kiến hot 2. Tải tệp một khách giả lập theo mẫu bên dưới. Tên tệp hiện trên bộ chọn, hàng hiển thị **Đã duyệt**, focus chuyển tới tiêu đề xem trước. Đổi email thành `invalid` và xem trước lại thì hàng báo lỗi email và nút xác nhận bị vô hiệu hóa. |
| Hồ sơ trên trình duyệt chưa cài ví | Chuyển sang Linh rồi mở hồ sơ Linh. Phần **Ví Solana** hướng dẫn dùng ví hỗ trợ ký thông điệp. Bước này kiểm tra trạng thái chưa cài ví trên trình duyệt. |

Tệp giả lập dùng cho ảnh xem trước.

```csv
name,email,approval_status
Khách Kiểm Thử,qa-ux@example.invalid,approved
```

Một dòng có trạng thái `approved` và email sai hiện đồng thời trong số **đã duyệt** và số **lỗi** ở phần tổng hợp. Dòng nêu lỗi cụ thể và nút xác nhận bị vô hiệu hóa. Lượt kiểm tra dùng xem trước CSV và đổi vai qua phiên demo. Sau khi kiểm tra, API vẫn trả A và B đều có 0 điểm hot và 0 đăng ký. Phần ghi dữ liệu đi theo [kịch bản tích hợp](../runbook.md#kịch-bản).

## Ảnh chụp

- Máy tính [sáng](ux-desktop-light.png) và [tối](ux-desktop-dark.png).
- Điện thoại 360 px [sáng](ux-mobile-light.png) và [tối](ux-mobile-dark.png).
- [CSV giả lập trên điện thoại 360 px](ux-mobile-import-preview.png).


Sau review, đã sửa tổng hợp CSV lỗi. Điều phối chạy lại bản đang phục vụ qua cổng 4300 với một dòng approved có email sai. Kết quả trực tiếp: total=1, approved=0, checkedIn=0, errors=1; A và B vẫn bằng 0. Có regression test trong backend.
