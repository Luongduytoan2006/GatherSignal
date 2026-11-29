# GatherSignal · Live demo / Hướng dẫn trình diễn

Open the [English pitch slides](GatherSignal-Live-Pitch-EN.pdf) and the [English passport demo](https://gathersignal.vercel.app/?demo=passport&lang=en) in separate windows. Rehearse in [Vietnamese](https://gathersignal.vercel.app/?demo=passport&lang=vi). From the calendar, the same demo opens through **Carry your reputation from Club A to Club B / Mang uy tín từ CLB A sang CLB B**.

Mở sẵn PDF và web ở hai cửa sổ. Chuẩn bị tài khoản An, `builder@example.test`, cùng mật khẩu demo do nhóm cung cấp riêng. Nếu An đã giữ chỗ ở **Solana Workshop**, làm bước hủy ở cuối trước khi quay lại. Dành khoảng 75 giây cho phần web.

## Cross-club credential / Một chứng nhận, hai câu lạc bộ

### 1. Show what Club A signed / Giới thiệu chứng nhận · 0–15s

Point to **Issued by / Nơi cấp**, **Issued to / Người nhận**, **Contribution / Đóng góp** and the rank **55**. Chỉ vào nhãn **Solana simulation · LiteSVM / Mô phỏng Solana · LiteSVM**.

> **EN** “An led a Solana workshop for Club A. The club signed a credential recognizing that contribution at rank 55. Can he use it when a different club hosts the next event?”
>
> **VI** “An từng hướng dẫn một workshop Solana ở CLB A. CLB ký chứng nhận, ghi nhận đóng góp của An ở mốc 55. Nếu buổi tiếp theo do CLB khác tổ chức, An dùng lại chứng nhận này thế nào?”

### 2. Present it as An / Đăng nhập bằng tài khoản An · 15–30s

Click **Log in / Đăng nhập** inside the demo. Enter An’s email and password. The app returns to **Use at Club B / Dùng tại CLB B**. Nếu đang đăng nhập nhầm tài khoản, bấm **Switch account / Đổi tài khoản**, **Log out / Đăng xuất**, rồi đăng nhập lại bằng tài khoản An.

> **EN** “I’m signing in as An, the holder in this demo. His email opens the account. Club A’s signature is what Club B will check.”
>
> **VI** “Tôi đăng nhập bằng tài khoản An, người nhận chứng nhận trong demo này. Email dùng để vào tài khoản. CLB B sẽ kiểm tra chữ ký của CLB A.”

### 3. Let Club B verify / Cho CLB B xác minh · 30–45s

Click **Verify at Club B / Xác minh tại CLB B**. Wait for **Club B verified An’s builder rank. / CLB B đã xác minh mốc builder của An.** Chỉ vào số điểm dự kiến. Ở bước này An vẫn chưa đăng ký.

> **EN** “Club B chooses to trust Club A’s issuer key. It checks the signature, the recipient and the signed rank before accepting the credential.”
>
> **VI** “CLB B chủ động chọn tin khóa cấp của CLB A. Hệ thống kiểm tra chữ ký, người nhận và mốc điểm được ký trước khi chấp nhận chứng nhận.”

### 4. Use the rank at a real event / Áp dụng khi đăng ký · 45–65s

Click **Register for Solana Workshop / Đăng ký Solana Workshop**, then **Open event / Mở sự kiện**. Scroll to **Where does the hot score come from? / Điểm hot đến từ đâu?** Show An’s row with the **Simulated Solana credential / Chứng nhận mô phỏng Solana** label. Đọc phần điểm cạnh tên An. Nếu tài khoản chưa có điểm tham dự, An góp **+55**. Nếu đã có điểm tham dự, giao diện hiển thị **55 + phần thưởng hiện có**. Tổng điểm của sự kiện còn gồm các khách khác.

> **EN** “The workshop now has An’s registration. You can see exactly how much heat he contributed, and which credential Club B accepted.”
>
> **VI** “Workshop đã ghi nhận An đăng ký. Mọi người nhìn được An đóng góp bao nhiêu điểm hot và CLB B đã chấp nhận loại chứng nhận nào.”

### 5. Show the evidence and close / Chỉ bằng chứng rồi kết · 65–75s

Click **Back / Quay lại → Inspect the proof / Xem bằng chứng kỹ thuật**. Show the issuer and recipient keys plus the transaction signature. **Open proof JSON / Mở bằng chứng JSON** opens the signed evidence in a new tab. Chuyển về PDF và trang ảnh nhóm để kết.

> **EN** “The issuer signed a real Solana transaction. We ran the attestation program in a local simulation. Another club can inspect the same signed evidence. GatherSignal stores the RSVP and calculates event heat.”
>
> **VI** “Bên cấp đã ký một giao dịch Solana thật. Nhóm chạy chương trình chứng nhận trên môi trường mô phỏng cục bộ. CLB khác có thể tự kiểm tra cùng bộ bằng chứng đã ký. GatherSignal lưu đăng ký và tính điểm hot.”

**Demo scope / Phạm vi.** The credential is pre-issued. An and the member-to-recipient mapping are seeded. The stage demo verifies the saved signed transaction and recorded program output. Live issuing, a public devnet transaction and community voting are outside this flow. Chữ ký cho biết CLB A đã xác nhận điều gì. Việc An thực sự hướng dẫn workshop là nhận định của CLB A. CLB B tự quyết định có tin tổ chức đó hay không.

## Rehearse again / Tập lại

In **Solana Workshop**, select **Cancel registration / Hủy đăng ký → Confirm cancellation / Xác nhận hủy → Back / Quay lại**. The event subtracts An’s exact saved contribution. Bấm **Xác minh tại CLB B** để bắt đầu lại. Nếu An đã đăng ký qua form thường, dùng cùng bước hủy trước khi thử bằng chứng nhận.

## Optional regular-member demo / Luồng người mới và Luma

- **New member / Người mới.** In another private window, open **Welcome Workshop** and select **Create account / Tạo tài khoản**. Enter a new demo email, display name and password. Click **Confirm registration / Xác nhận đăng ký**. Số người và độ hot cùng tăng 1, số check-in giữ nguyên. Chọn công khai hồ sơ nếu muốn khán giả khác cũng thấy tên người đóng góp.
- **Luma check-in.** In a separate host session, open **Solana Build Day → Import guests from Luma / Nhập khách từ Luma**. Make copies of the [registration CSV](demo-nguoi-moi/01-ha-my-dang-ky.csv) and [check-in CSV](demo-nguoi-moi/02-ha-my-check-in.csv) with the new member’s demo email. For each file, use **Upload a CSV / Tải tệp CSV → Preview CSV / Xem trước CSV → Confirm CSV import / Xác nhận nhập CSV**, registration first. Lần check-in đầu cộng 0,1 cho hồ sơ. Khi người mới đăng ký một sự kiện form khác, phần đóng góp mới là 1,1. Workshop trước vẫn giữ mức đóng góp đã chốt.
- **Search / Tìm sự kiện.** In **Explore / Khám phá**, try **Find events with AI / Tìm sự kiện với AI**. Nếu thấy **RULE-BASED SEARCH / TRUY XUẤT CỤC BỘ**, giới thiệu đây là kết quả lọc từ dữ liệu sự kiện công khai.

[English and Vietnamese slide narration / Lời nói theo slide](pitch-speaker-notes.md).