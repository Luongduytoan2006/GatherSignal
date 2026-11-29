# GatherSignal

A guest list shows who signed up. GatherSignal shows what those people have contributed. Builders carry one reputation score across clubs, and attendees can see how each public registration contributes to an event’s **hot score**.

[Try the cross-club demo in English](https://gathersignal.vercel.app/?demo=passport&lang=en) · [Xem demo tiếng Việt](https://gathersignal.vercel.app/?demo=passport&lang=vi) · [English pitch slides](docs/GatherSignal-Live-Pitch-EN.pdf) · [Demo walkthrough](docs/live-demo-guide.md)

![GatherSignal event calendar](docs/evidence/showcase/01-lich-cong-dong.png)

## How one contribution travels across clubs

1. **Club A recognizes a builder.** An led a Solana workshop. Club A signs a credential recording the contribution, his wallet address and rank **55**.
2. **Club B checks the proof.** When An registers through the passport demo, the backend verifies Club A’s signature against a trusted issuer key and checks the recipient, contribution and rank. A judge can download the same proof and run the verifier independently.
3. **The event gains 55 points.** If the event starts at **301** and An registers with **55**, its hot score becomes **356**. An keeps his **55** across both clubs. Cancelling removes his contribution from the event total. Confirming the same registration twice counts it once.

## What Solana verifies

The demo uses the **Solana Attestation Service (SAS)** to record who vouched for whom and for what contribution. The signed example transaction ran in **LiteSVM**, a local Solana test environment. The web app verifies the saved receipt, including the issuer’s Ed25519 signature and SAS account data. The issuing club is responsible for judging the contribution. Registrations, check-ins and event totals live in the application database. Wallet linking is a separate flow where a member signs a challenge to prove control of an address.

The demo receipt has no public Devnet transaction ID. To verify it locally with Node.js 24+, run the following from the repository root. [Receipt and replay guide](backend/chain/PASSPORT.md) · [Verifier source](backend/chain/passport.mjs)

```sh
npm --prefix backend/chain ci
npm --prefix backend/chain run verify:passport
```

## Technology used in the MVP

| Technology | What it does |
| --- | --- |
| React, TypeScript, Vite and CSS | Render the bilingual calendar, builder profiles, event score breakdown and credential verification screen. |
| NestJS on Node.js | Handles email/password sessions, checks organizer permissions and applies reputation and registration rules. |
| PostgreSQL and SQLite | Store profiles, rank decisions, registration weights and check-ins. The hosted app uses PostgreSQL. Local development defaults to SQLite. |
| Solana Attestation Service, Solana Kit and LiteSVM | Issue and independently verify the sample workshop credential. Python with solders is used to replay the signed transaction locally. |
| Luma CSV and club forms | An organizer can preview and import a Luma guest list. A member can also register directly through a club form using the same GatherSignal account. |
| Optional LLM API | Reranks matching public events and builders. Local search still works without an API key. |
| GitHub Actions and Vercel | Actions tests the frontend, API and Solana verifier. Vercel builds the React site and serves the NestJS API when changes reach main. |

## How reputation grows

Everyone starts at **1**. The first confirmed check-in at each event adds **0.1**, up to a **0.9** attendance bonus. Organizers with admin access review evidence before awarding a higher base rank. Each approved registration captures the member’s score at that moment, so later check-ins do not retroactively change an event’s hot score.

**Next step:** let members nominate people who helped them, then let organizers review endorsements from independent contributors before awarding a higher rank.

## Chạy trên localhost

Cần **Node.js 24 trở lên** và **npm**. Sau khi clone repo, mở terminal tại thư mục chứa README này. Cài các gói cho frontend, backend và bộ xác minh Solana:

```powershell
npm --prefix backend ci
npm --prefix backend/chain ci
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

Mở [lịch GatherSignal](http://127.0.0.1:4300). Nếu lịch không tải, kiểm tra [trạng thái backend](http://127.0.0.1:4301/api/health). Dùng giao diện đăng nhập bằng email và mật khẩu để mở tài khoản thành viên. Cấu hình mặc định đủ để chạy luồng CSV và form. Các tùy chọn Luma, Ollama và ví devnet có trong [runbook](docs/runbook.md) và [hướng dẫn Solana](docs/solana.md).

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
│   ├── src/          NestJS, phân quyền, nghiệp vụ, PostgreSQL và SQLite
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
