# AGENTS.md

## 1. Suy nghĩ trước khi code

- Đọc yêu cầu, cách chạy và luồng hiện tại trước khi chọn cách làm.
- Nêu giả định, cách hiểu và đánh đổi có ảnh hưởng đến người dùng hoặc contract. Hỏi khi thiếu quyết định ảnh hưởng đến phạm vi, dữ liệu hoặc hành động bên ngoài.
- Đề xuất cách đơn giản hơn nếu vẫn giữ đủ kết quả yêu cầu.

## 2. Ưu tiên sự tối giản

- Triển khai lượng code tối thiểu đủ cho toàn bộ tiêu chí nghiệm thu.
- Tận dụng logic và cấu trúc đang có. Tránh cấu hình dự phòng, phụ thuộc mới và lớp trừu tượng chỉ dùng một lần.

## 3. Chỉnh sửa như phẫu thuật

- Chỉ sửa các phần gắn với work item. Theo văn phong và ranh giới module hiện có.
- Dọn phần trở nên thừa do thay đổi của mình. Ghi nhận riêng lỗi hoặc mã thừa đã có từ trước.

## 4. Hành động hướng tới mục tiêu

- Đặt tiêu chí quan sát được cho luồng chính, lỗi có liên quan và trạng thái dữ liệu sau thao tác.
- Mỗi bước trong kế hoạch đi kèm cách kiểm tra. Đối chiếu từng tiêu chí với bằng chứng trước khi kết thúc.

## 5. Quy trình dự án

### 5.1 Điểm vào mỗi phiên

Đọc [mục lục](.agents/README.md), [roadmap](.agents/tasks/ROADMAP.md), [board](.agents/tasks/BOARD.md), rồi work item và mục Log tương ứng. Kiểm tra code, contract, trạng thái thực tế và test liên quan trước khi sửa.

### 5.2 Initiative và work item

Initiative ghi mục tiêu và thước đo. Work item có một kết quả kiểm chứng được, owner, reviewer, phạm vi, tiêu chí nghiệm thu, đánh giá bảo mật và lệnh verification. Tạo work item từ [mẫu](.agents/templates/TASK.md) và ghi trên board trước khi code. Với việc nhiều lớp, lưu kế hoạch trong `.agents/tasks/spec/<ID>/`.

### 5.3 Trình tự bắt buộc

1. **Intake.** Xác định work item, owner, reviewer, kết quả, phạm vi và baseline.
2. **Hiểu luồng hiện tại.** Lần theo giao diện, API, nghiệp vụ và lưu trữ. Ghi phần nào còn là greenfield.
3. **Chốt contract và kế hoạch.** Dùng `prep` để điều tra, thiết kế, phản biện và đối chiếu plan với acceptance. Chốt quyền, dữ liệu, điều kiện lỗi và cách kiểm tra trước khi chuyển `ready`.
4. **Triển khai tối thiểu.** Dùng `cook` theo các vòng sửa nhỏ, chạy kiểm tra và quan sát kết quả.
5. **Xác minh, review và đóng.** Chạy các kiểm tra phù hợp, ghi bằng chứng cho từng tiêu chí, review diff và đồng bộ trạng thái trên board. Ghi rõ các mục còn thiếu bằng chứng.

[Xem chi tiết vòng đời work item](.agents/workflows/DELIVERY.md).

### 5.4 Bảo mật và điều kiện hoàn thành

- Trả lời bốn câu về dữ liệu nhạy cảm, quyền theo tài nguyên, đầu vào không tin cậy và tác động phụ. Khi liên quan, thêm ma trận quyền/đầu vào và kiểm tra backend trực tiếp trên dữ liệu dev/test.
- Backend cưỡng chế quyền và quy tắc điểm. Kiểm tra đường hợp lệ cùng các ca từ chối hoặc lặp lại có ảnh hưởng đến dữ liệu.
- Chuyển `done` sau khi tiêu chí nghiệm thu có bằng chứng, các kiểm tra liên quan đạt và reviewer đã review. Ghi rõ lỗi hoặc giới hạn còn lại trong work item.

### 5.5 Tài liệu dùng chung và dữ liệu riêng

Lưu kiến trúc, workflow và tiến độ có thể chia sẻ trong kho này. Để ghi chú cá nhân ở ngoài Git. Giữ credential, token, dữ liệu người tham dự và tệp môi trường thực ra khỏi tài liệu, log và dữ liệu seed. Xác nhận đúng đích và quyền trước khi reset dữ liệu, deploy hoặc gửi thông tin ra ngoài.

### 5.6 Hướng dẫn và kỹ thuật

`AGENTS.md` → kiến trúc → workflow → task spec → hướng dẫn kỹ thuật. Đọc [định tuyến](.agents/workflows/SKILLS.md) khi cần lựa chọn trình tự làm việc. Dùng contract của dự án khi ví dụ kỹ thuật sử dụng stack khác.
