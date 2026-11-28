# Nhật ký QA

Môi trường demo cục bộ. Frontend `127.0.0.1:4300`, backend `127.0.0.1:4301`. Kiểm thử tích hợp cần một DB demo mới để có hot A và B bằng 0 lúc bắt đầu.

## Kết quả tài liệu

| Kiểm tra | Kết quả |
| --- | --- |
| `pdfinfo docs/GatherSignal-Pitch-MVP.pdf` | 8 trang ngang, 960 × 540 pt, tỷ lệ 16:9 |
| `pdftoppm` rồi kiểm tra ảnh render của 8 trang | Kiểm tra trực quan toàn bộ trang, chữ tiếng Việt, số lớn và lề |
| `pdftotext -layout -enc UTF-8 docs/GatherSignal-Pitch-MVP.pdf -` | Trích xuất đúng chuỗi 1 + 1 = 2, 2 + 55 = 57 và 55,1. Slide cuối ghi bộ seed |

## Nghiệm thu trên localhost · 28/11/2026

Điều phối chạy lại các lệnh bên dưới trên Windows với Node 24.16.0. Bản trình diễn dùng dữ liệu mẫu, database tích hợp tách riêng và địa chỉ ví thử.

| Kiểm tra | Kết quả trực tiếp |
|---|---|
| `npm --prefix backend test` | Build TypeScript và 14 kiểm thử HTTP/nghiệp vụ đạt, gồm phân quyền, dữ liệu cũ, nhập lặp, giới hạn 0,9, chữ ký ví và bằng chứng không hợp lệ. |
| `npm --prefix frontend run build` | Vite build thành công, đóng gói font Inter với tập ký tự tiếng Việt. |
| `npm --prefix frontend test` | Chrome chạy qua Vite + Nest + SQLite tạm. Đổi vai, duyệt mốc, nhập CSV, ký thử thách qua ví thử, xem hồ sơ, tìm kiếm, đăng ký B rồi hủy. |
| `node scripts/acceptance.mjs` | A đạt 2 rồi 57. Check-in và nhập lại vẫn 57, builder đạt 55,1. B đạt 55,1 rồi về 0 khi hủy. Đọc lại A vẫn 57. |
| Truy vấn Ollama cục bộ | API thật trả `mode=llm`, chọn Workshop B cho truy vấn workshop Solana. Model được kiểm tra là qwen3:8b. |
| `npm --prefix backend/chain test` | 9 ca kiểm tra chứng nhận đạt, gồm sai chủ đề, sai mốc, sai ví, bên cấp, chương trình hoặc hết hạn. |
| `node simulation.mjs` trong backend/chain | LiteSVM thực thi bytecode SAS lấy từ devnet, cấp credential, schema, attestation mốc 55 trong bộ nhớ và giải mã kiểm tra lại thành công. Cần Python với solders 0.29.0. |

### Giao diện

Kiểm tra trên Chrome với desktop 1440 px và mobile 360 px. Giao diện sáng/tối, lọc nguồn, xem người đóng góp và import có bằng chứng trong [thư mục ảnh QA](evidence/). Reviewer đã tìm ra lỗi fallback font tiếng Việt và mất tiêu điểm/trạng thái khi quay lại kết quả tìm kiếm. Sau chỉnh sửa đã kiểm tra lại font, vị trí focus và chiều rộng thực tế.

### Phạm vi còn phụ thuộc bên ngoài

Devnet trả dữ liệu chương trình SAS. Ví cấp thử nghiệm có số dư 0, RPC faucet trả HTTP 410 và bước gửi thật bị từ chối khi kiểm tra phí. Vì vậy chưa có giao dịch phát hành công khai của dự án; đường chạy tiếp nằm trong [hướng dẫn devnet](solana.md). Việc nhập CSV thật cần tệp của host, cùng các email đã đối chiếu. Những tài khoản trong kịch bản mặc định dùng phiên demo localhost.

Log chạy lại ở [API](evidence/api-tests.txt), [build FE](evidence/frontend-build.txt), [Chrome E2E](evidence/browser-tests.txt), [luồng điểm](evidence/score-flow.txt), [Solana](evidence/chain-tests.txt) và [UX](evidence/ux-review.md).

## Pitch cập nhật · 17 trang

Đã render PDF 17 trang ngang 960 × 540 pt. Văn bản trang 1–8 khớp bản pitch ban đầu. Trang 9–17 có ảnh chụp từ Chrome dùng SQLite tạm, ghi rõ vai trò, thao tác và kết quả. Luồng kiểm thử đạt với Build Day 2 rồi 57, An 55,1 và Workshop B từ 55,1 về 0.
