# GatherSignal

GatherSignal giúp người đi sự kiện trả lời hai câu hỏi: *Ai trong cộng đồng đã đăng ký? Sự kiện này được chú ý đến mức nào?* Một thành viên có cùng hồ sơ dù họ đăng ký qua Luma hay form riêng của CLB. Khách xem được điểm hot của sự kiện và phần đóng góp của từng người đã chọn công khai hồ sơ.

![Lịch GatherSignal với bộ dữ liệu showcase](docs/evidence/showcase/01-lich-cong-dong.png)

## Điểm hoạt động thế nào?

Thành viên bắt đầu ở **1 điểm**. Admin có thể xét mốc cho builder có đóng góp và ghi căn cứ công khai. Check-in lần đầu ở mỗi sự kiện cộng **0,1** điểm cá nhân, tối đa **0,9** điểm tham dự trên mốc hiện tại. Khi đăng ký được xác nhận, GatherSignal chốt mức ảnh hưởng của người đó cho sự kiện. **Điểm hot bằng tổng các mức đã chốt của những đăng ký còn hiệu lực.**

Ví dụ, hai thành viên mới đăng ký Build Day qua Luma mang đến 2 điểm hot. An được admin duyệt mốc 55 và đăng ký, đưa Build Day lên **57**. Sau check-in, điểm cá nhân của An lên **55,1** và Build Day giữ **57**. An dùng form của CLB khác thì sự kiện mới nhận **55,1**. Hủy chỗ ở đó sẽ rút đúng phần điểm này.

| Thành phần | Vai trò trong MVP |
| --- | --- |
| Luma và form CLB | Host của Build Day xem trước rồi nhập CSV xuất từ Luma. Ở sự kiện dùng form riêng, thành viên gửi hoặc hủy đăng ký bằng phiên của mình. Bản demo dùng vai trò cục bộ. |
| SQLite | Lưu sự kiện, hồ sơ, điểm, đăng ký, lượt check-in, liên kết ví và căn cứ xét mốc. |
| Solana | Thành viên ký thông điệp để chứng minh quyền sở hữu ví. Khi có chứng nhận mốc 55 của An trên devnet, admin có thể yêu cầu backend đối chiếu địa chỉ ví, bên cấp và nội dung chứng nhận. Hồ sơ hiển thị nguồn xét mốc. |
| AI | Tìm sự kiện hoặc người theo dữ liệu công khai. Có thể cấu hình mô hình cục bộ để xếp hạng gợi ý. Bản mặc định hoạt động với tìm kiếm theo quy tắc. |

## Chạy trên localhost

Cần **Node.js 24 trở lên** và **npm**. Sau khi clone repo, mở terminal tại thư mục chứa README này. Cài hai phần một lần:

```powershell
npm --prefix backend ci
npm --prefix frontend ci
```

**Terminal 1 — backend** chạy lệnh sau và giữ terminal mở. Lần khởi động đầu tiên tạo `backend/data/gathersignal.sqlite`.

```powershell
npm --prefix backend run dev
```

**Terminal 2 — frontend** cũng bắt đầu từ thư mục gốc:

```powershell
npm --prefix frontend run dev
```

Mở [lịch GatherSignal](http://127.0.0.1:4300). Nếu lịch không tải, kiểm tra [trạng thái backend](http://127.0.0.1:4301/api/health). Chọn **Phiên demo** để đóng vai thành viên, builder, host hoặc admin. Cấu hình mặc định đủ để chạy luồng CSV và form. Các tùy chọn Luma, Ollama và ví devnet có trong [runbook](docs/runbook.md) và [hướng dẫn Solana](docs/solana.md).

### Chọn dữ liệu để trình diễn

| Muốn xem | Cách chạy |
| --- | --- |
| Từng bước tính điểm của An | Dùng database mới. Hai sự kiện ban đầu có hot 0. Làm theo [kịch bản 8 bước](docs/runbook.md#kịch-bản). |
| Lịch đông người để pitch | Sau khi backend tạo database, chạy lệnh bên dưới từ gốc repo rồi tải lại trang. Trên database mặc định mới, kết quả là **16 sự kiện, 48 hồ sơ công khai, 274 đăng ký đã duyệt và 59 check-in**. |

```powershell
node backend/scripts/seed-showcase.cjs backend/data/gathersignal.sqlite
```

Chạy lại lệnh trên cùng database sẽ giữ nguyên dữ liệu. Nếu dùng `GS_DB_PATH`, truyền đúng đường dẫn database đó cho script. Để diễn lại từ hot 0, xem cách [chạy với tệp SQLite mới](docs/runbook.md#khởi-động).

## Cấu trúc codebase

```text
GatherSignal/
├── frontend/
│   ├── src/          React, TypeScript, API client, lịch, hồ sơ và ví
│   ├── public/       Logo, ảnh sự kiện và tài sản nhận diện
│   └── tests/        Luồng trình duyệt chạy với API và SQLite cô lập
├── backend/
│   ├── src/          NestJS, phân quyền, nghiệp vụ và SQLite
│   ├── chain/        Solana Attestation Service, cấp và kiểm tra chứng nhận
│   ├── scripts/      Nạp bộ dữ liệu showcase
│   ├── tests/        Kiểm thử API, quy tắc điểm và seed
│   └── data/         SQLite local, được tạo khi chạy
├── scripts/          Kiểm tra luồng điểm qua HTTP
├── docs/             Kiến trúc, runbook, QA, hướng dẫn Solana và slide PDF
│   ├── brand/        Logo tham chiếu, bộ màu, mẫu poster
│   └── evidence/     Log kiểm thử, ảnh UI và bộ ảnh showcase
├── .agents/          Board, work item, kế hoạch, mẫu và quy trình
├── AGENTS.md         Quy tắc làm việc trong repo
└── README.md
```

Muốn lần theo một đăng ký, bắt đầu ở [màn chi tiết sự kiện](frontend/src/EventDetail.tsx), theo [API client](frontend/src/api.ts) đến [route và kiểm tra phiên](backend/src/api.ts), rồi tới [quy tắc tính điểm](backend/src/community.ts) và [schema SQLite](backend/src/database.ts). Với luồng ví, điểm vào là [Wallet.tsx](frontend/src/Wallet.tsx), [xác minh chữ ký](backend/src/wallet.ts) và [đối chiếu chứng nhận devnet](backend/chain/proof.mjs).

## Quy tắc khi sửa code

1. Mở work item trên board, ghi người phụ trách, người review, kết quả cần đạt và cách kiểm tra. Dùng `prep` để lần theo luồng hiện tại và chốt phạm vi trước khi sửa.
2. Dùng `cook` để sửa từng phần nhỏ. Frontend hiển thị kết quả API. Backend chịu trách nhiệm xác minh phiên, quyền trên sự kiện, tính điểm và ghi dữ liệu. Điểm trong SQLite dùng số nguyên theo đơn vị 0,1.
3. Thay đổi đường ghi phải bảo toàn dữ liệu khi lặp lại thao tác. Ví dụ, nhập lại cùng CSV hay check-in lần hai phải giữ đúng điểm. Kiểm cả đường thành công và trường hợp người dùng thiếu quyền.
4. Giữ tệp môi trường thật, khóa ví, SQLite cá nhân và CSV khách trên máy. Dùng dữ liệu giả lập trong test, ảnh demo và ví dụ tài liệu.
5. Chạy kiểm thử tương ứng, ghi lệnh và kết quả vào work item, review diff rồi mới đóng trên board. Quy trình đầy đủ ở [AGENTS.md](AGENTS.md), [board](.agents/tasks/BOARD.md) và [hướng dẫn giao việc](.agents/workflows/DELIVERY.md).

### Lệnh kiểm tra

Chạy từ thư mục gốc. Bài kiểm thử trình duyệt cần Chrome hoặc Chromium. Nếu trình duyệt nằm ngoài đường dẫn mặc định, đặt `CHROME_PATH` đến tệp thực thi.

```powershell
npm --prefix backend test
npm --prefix frontend run build
npm --prefix frontend test
node scripts/acceptance.mjs
```

Nếu sửa phần chứng nhận, cài các gói riêng trong module Solana rồi chạy:

```powershell
npm --prefix backend/chain ci
npm --prefix backend/chain test
```

## Tài liệu trình bày

- [Pitch PDF tiếng Việt · 17 slide ngang](docs/GatherSignal-Pitch-MVP.pdf) gồm 8 trang pitch và 9 trang demo có ảnh thao tác. Bắt đầu trình diễn ở trang 9, từ nhập CSV Luma đến check-in, đăng ký qua form, hủy chỗ và tìm sự kiện.
- [Bộ 9 ảnh giao diện](docs/evidence/showcase/README.md) cho thấy lịch showcase, người đóng góp, điểm cá nhân và màn xác minh ví.
- [Kiến trúc](docs/architecture.md), [hướng dẫn demo](docs/runbook.md) và [nhật ký QA](docs/qa.md) dùng khi bàn giao hoặc chuẩn bị trình diễn.

- [Triển khai và CI/CD](docs/deploy.md) mô tả build, kiểm thử và tự cập nhật bản production khi push vào `main`.
