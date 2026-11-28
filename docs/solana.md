# Xác nhận mốc builder trên Solana

Màn hình admin có hai kết quả khác nhau. Mốc nội bộ là dữ liệu trình diễn. Chứng nhận devnet chỉ được hiển thị sau khi backend đọc và kiểm tra các tài khoản trên Solana. Email và CSV luôn nằm ngoài chuỗi.

## Chuẩn bị devnet

Chạy `npm --prefix backend/chain ci`. Trên localhost, chọn phiên builder, kết nối ví hỗ trợ ký thông điệp và ký thử thách của backend để liên kết địa chỉ. Admin dùng ví cấp chứng nhận dành riêng cho devnet, đã có SOL thử nghiệm để chịu phí và tiền thuê tài khoản. Trong file riêng `backend/.env.local`, đặt:

- `GS_ISSUER_KEYFILE` là đường dẫn tuyệt đối tới file JSON keypair **devnet** của bên cấp, giữ riêng trên máy.
- `GS_ISSUER_ADDRESS` là địa chỉ công khai của chính bên cấp được hệ thống tin cậy.
- `GS_BUILDER_WALLET` là địa chỉ công khai của builder đã liên kết. CLI dùng địa chỉ này khi ký phát. Backend xác minh người nhận bằng ví đã liên kết với phiên builder.

Khởi động lại backend sau khi đổi môi trường. Tại gốc repo chạy `npm --prefix backend/chain run issue`. Lệnh dẫn xuất địa chỉ credential, schema và attestation theo bên cấp và người nhận, chỉ tạo các tài khoản còn thiếu. Khi xác nhận thành công, lệnh in địa chỉ chứng nhận và đường dẫn Explorer. Admin dán địa chỉ vào hồ sơ builder để xác minh. Chứng nhận của demo có chủ đề Solana và mốc 55.

## Kiểm thử phát hành

- `npm --prefix backend/chain test` kiểm tra chủ sở hữu chương trình, issuer, người nhận, trạng thái schema, hạn, chủ đề và mốc.
- Để thực thi các instruction thật trong ngân hàng thử nghiệm cục bộ, tạo Python venv, cài `solders==0.29.0`, đặt `GS_SIM_PYTHON` trỏ tới Python trong venv. Đứng tại `backend/chain` rồi chạy `node simulation.mjs`. Test tải bytecode SAS công khai từ devnet, dùng LiteSVM để cấp và giải mã cả ba tài khoản. Kết quả mô phỏng được ghi riêng với giao dịch đã xác nhận trên mạng.

Trạng thái devnet ghi lại lần backend xác minh lúc admin duyệt. Backend giữ lý do xét mốc ban đầu nếu hồ sơ nâng từ mốc demo lên devnet.
