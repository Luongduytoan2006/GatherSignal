# Delivery

## 1. Intake

Đọc roadmap, board và log gần nhất. Tạo một work item nếu chưa có. Ghi owner, reviewer, outcome, scope in/out và trạng thái baseline. Mục còn quyết định mở ở `proposed`.

## 2. Điều tra luồng

Theo phạm vi, truy từ giao diện đến API client, route, logic nghiệp vụ, quyền, lưu trữ, nguồn tích hợp và test. Đối chiếu contract, dữ liệu và hành vi đang chạy. Ghi chỗ chưa có triển khai để định phạm vi greenfield.

## 3. Chốt contract và kế hoạch

Ghi acceptance có thể quan sát, API/dữ liệu/UI bị ảnh hưởng, bốn câu hỏi bảo mật và ma trận nếu cần. Viết mỗi bước với kiểm tra tương ứng. Phản biện thiết kế và dùng bước analyze để đối chiếu acceptance, phạm vi, quyền và ràng buộc kiến trúc. Chuyển `ready` khi plan đã đủ và quyết định mở đã được giải quyết.

## 4. Triển khai

Chuyển `in-progress` khi bắt đầu. Giữ contract tương thích hoặc đổi đồng bộ hai đầu. Dùng kiểm tra tập trung sau mỗi thay đổi. Review phạm vi và tính đơn giản trước khi chuyển `review`.

## 5. Xác minh và đóng

Chạy lint/typecheck/build nếu có, test theo phần bị chạm, sau đó kiểm tra API hoặc trình duyệt qua luồng thật khi liên quan. Khi chạm quyền, kiểm tra trực tiếp API với principal đúng quyền, sai quyền, tài nguyên sai phạm vi và trạng thái dữ liệu sau khi bị từ chối. Với PDF, kiểm tra nội dung trích xuất, kích thước trang và ảnh render.

Gắn từng tiêu chí nghiệm thu với lệnh hoặc thao tác đã chạy, kết quả, môi trường và giới hạn. Review diff và ghi log cùng trạng thái trên board. Nếu kết quả còn thiếu, giữ `review` hoặc `blocked` và ghi điều kiện mở lại. Ghi `done` khi đủ bằng chứng.

`YYYY-MM-DD · trạng thái cũ → mới · quyết định/kết quả · bằng chứng · việc tiếp theo`
