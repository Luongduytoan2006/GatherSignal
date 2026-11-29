# GS-THEME · Bộ chọn giao diện ở đầu trang

- Trạng thái `done`
- Initiative GS-MVP
- Owner Frontend
- Reviewer Điều phối MVP

## Outcome

Bộ chọn giao diện mở ngay dưới nút ở đầu trang, hiển thị rõ chế độ hiện tại và dùng được bằng bàn phím hoặc chạm.

## Phạm vi

- Giao diện và tương tác của nút ở đầu trang trong phiên khách và thành viên, cùng kiểm thử trên trình duyệt.
- Giữ tiếng Việt, quy tắc giao diện theo thiết bị, tùy chọn sáng/tối đã lưu và contract hiện tại của API.

## Acceptance

- [x] Danh sách nằm trong viewport và không làm dịch chuyển header trên desktop và điện thoại. Nút chọn không che chữ GatherSignal ở độ rộng nhỏ.
- [x] Dùng Tab và Enter để chọn, Escape để đóng và trả focus về nút. Bấm bên ngoài hoặc Tab ra ngoài đóng danh sách.
- [x] Hiển thị lựa chọn hiện tại. Sáng/tối được áp dụng, giữ khi tải lại và có thể trở về chế độ theo thiết bị.

## Bảo mật và dữ liệu

1. Dữ liệu nhạy cảm không áp dụng. Chỉ đọc chuỗi chế độ giao diện.
2. Quyền theo tài nguyên không áp dụng. Khách và thành viên cùng chỉnh cài đặt trên trình duyệt đang dùng.
3. Lựa chọn đến từ ba giá trị cố định. `localStorage` tiếp tục kiểm tra giá trị khi khởi tạo.
4. Lựa chọn chỉ ghi khóa `gs-theme` ở trình duyệt, có thể đổi lại ngay. Không gọi API hoặc thay đổi dữ liệu nghiệp vụ.

## Contract và plan

Bản `e8031f5` dùng một `select` trong suốt phủ lên biểu tượng. Trình duyệt tự quyết định vị trí và giao diện của danh sách. Thay bằng nút mở danh sách ba lựa chọn dùng chung màu và kiểu với ứng dụng. Giữ cơ chế áp dụng theme ở `App`. Dùng nút HTML cho mỗi lựa chọn để có thứ tự Tab tự nhiên. Định vị danh sách tuyệt đối dưới nút và kiểm tra việc mở không làm đổi kích thước header. Kiểm tra hồi quy bằng `npm --prefix frontend test`, build bằng `npm run build`, rồi smoke test ẩn danh trên production.

## Bằng chứng

- `npm run build` đạt cho backend và frontend. `git diff --check` đạt.
- `npm --prefix frontend test` đạt cả hai luồng Chrome với API và dữ liệu thử cô lập. Menu phiên khách được kiểm tra tại 280, 360, 390, 410, 421, 700 và 1440 px. Menu phiên thành viên được kiểm tra ở 360 px. Các kiểm tra bao gồm vị trí, trạng thái hiện tại, Tab, Enter, Escape, bấm ra ngoài, đổi ba chế độ và tải lại.
- Vercel, GitHub CI và smoke test trên `gathersignal.vercel.app` đạt với commit `702a644`. Chrome kiểm tra bàn phím ở 1440 px, chạm ở 390 px, giữ giao diện sau tải lại và `/api/health` trả `200`.
- Commit `191800f` đã lên production. Chrome kiểm tra lại ở 1440 và 390 px, xác nhận nút và chữ GatherSignal không chồng lên nhau, menu nằm trong khung nhìn, cả ba chế độ có thể chọn và tùy chọn được giữ sau tải lại. Vercel và [GitHub CI](https://github.com/Luongduytoan2006/GatherSignal/actions/runs/46222853614/job/141221237395) đều đạt.

## Log

2026-11-29 · intake → ready → in-progress · xác định nguyên nhân ở cách browser render `select`, chốt dùng các nút trong panel định vị theo nút điều khiển.

2026-11-29 · in-progress → review · build, kiểm thử Chrome và review diff đạt tại máy phát triển · chờ xác minh trên production và reviewer.

2026-11-29 · review · kiểm tra ảnh production phát hiện nút chồng lên chữ GatherSignal trong header khách ở 390 px. Mở rộng breakpoint dùng hai hàng lên 420 px, chạy lại build và cả hai luồng Chrome với các điểm quanh breakpoint.

2026-11-29 · review → done · điều phối MVP review diff, trạng thái trợ năng và cách đóng menu. Kiểm thử desktop và mobile trên production đạt với `191800f`.
