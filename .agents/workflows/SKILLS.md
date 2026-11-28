# Định tuyến theo công việc

| Việc | Hướng dẫn |
| --- | --- |
| Phân tích và chốt việc nhiều lớp | `prep` gồm điều tra, thiết kế, phản biện và analyze; lưu kế hoạch dưới `.agents/tasks/spec/<ID>/` |
| Triển khai | `cook` theo vòng trạng thái, sửa, chạy kiểm tra và quan sát |
| API, quyền và dữ liệu | Dùng ma trận trong work item; kiểm tra API trực tiếp trên môi trường dev/test |
| Kiểm tra giao diện | Browser smoke trên frontend 4300 và backend 4301; ghi các màn hình và trạng thái thực sự đã kiểm tra |
| Kiểm tra PDF | Render từng trang; đối chiếu trích xuất tiếng Việt, số liệu và kích thước slide |
| Review và bàn giao | Đối chiếu acceptance và bằng chứng theo [Delivery](DELIVERY.md) |

Mọi kỹ thuật tuân theo [AGENTS.md](../../AGENTS.md), [kiến trúc](../../docs/architecture.md) và contract hiện tại.
