# GS-BRAND · Nhận diện GatherSignal
Owner Frontend · Reviewer điều phối · Initiative GS-MVP · Done (localhost)

## Outcome và acceptance
Lịch sự kiện, poster và thẻ điểm cá nhân dùng cùng hệ nhận diện trắng/hồng. Hiển thị nguồn xét duyệt và cách lưu dữ liệu bên cạnh điểm. Hai theme dùng được trên điện thoại và desktop. Có ảnh demo.

## Contract và kế hoạch
Frontend đọc hồ sơ và credential hiện tại từ Nest; SQLite lưu nghiệp vụ, Solana SAS devnet là nguồn chứng nhận ngoại vi khi admin xác minh. Không đổi API. Dùng ảnh thiết kế riêng cho Build Day, logo vector hiện có làm nền tảng, thẻ ảnh hưởng và nhãn nguồn xác minh gắn với dữ liệu thật. Bảo toàn luồng form, CSV, ví và bàn phím. Build + E2E + kiểm tra trực quan Chrome.

## Bảo mật
Thay đổi lớp trình bày, giữ quyền đọc/ghi, chỉ hiện dữ liệu công khai hoặc dữ liệu của phiên có quyền. Trạng thái chứng nhận chỉ lấy từ backend, tránh huy hiệu xác minh giả. Không đưa ví, email hay dữ liệu thật lên ảnh. Không ghi dữ liệu demo trong QA trên phiên đang chạy.

## Log
Đã đọc luồng Calendar → Profile → API và schema lưu ví, chứng nhận. Chọn ứng dụng bộ nhận diện trực tiếp vào MVP.

## Bằng chứng
Đã kiểm tra ảnh Chrome trên localhost ở 390 × 844 (sáng), 360 × 800 (tối), 1440 × 1000 (sáng), không có yêu cầu HTTP lỗi, lỗi JS hoặc cuộn ngang. Ảnh trong docs/evidence/brand-*.png. Ảnh hồ sơ 55,1 chụp từ DB kiểm thử độc lập sau khi duyệt mốc 55 và check-in; demo thật vẫn nguyên trạng. Browser E2E xác nhận badge và không có link Explorer cho trạng thái none/demo. FE build đạt, E2E Chrome 1/1, backend 14/14, verifier SAS 9/9. Đã đối chiếu poster và thẻ điểm với ảnh thực tế.
