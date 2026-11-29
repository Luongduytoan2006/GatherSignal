# Triển khai GatherSignal

Mỗi lần push hoặc merge vào `main`, kết nối GitHub của Vercel tạo một bản Production cho project `gathersignal`. Sau khi build thành công, Vercel tự cập nhật [gathersignal.vercel.app](https://gathersignal.vercel.app). Project dùng gói Vercel Hobby. [Cách Vercel triển khai từ Git](https://vercel.com/docs/git#production-branch)

## Kiểm tra trước khi merge

Workflow [CI](../.github/workflows/ci.yml) chạy khi mở hay cập nhật PR vào `main` và khi có commit mới trên `main`. Job `Build and test` kiểm tra API và luồng điểm, xác minh bằng chứng Solana, build frontend rồi chạy kiểm thử Chromium. Dữ liệu kiểm thử nằm trong SQLite tạm hoặc bộ nhớ. Workflow dùng runner Ubuntu tiêu chuẩn, miễn phí cho repo công khai. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Đợi job `Build and test` đạt trên PR rồi merge. Vercel xử lý lần push lên `main` ngay khi nhận sự kiện từ GitHub. Với cấu hình hiện tại, việc cập nhật domain dựa trên kết quả build của Vercel và diễn ra độc lập với CI.

## Xác minh bản đang chạy

1. Trong [GitHub Actions](https://github.com/Luongduytoan2006/GatherSignal/actions/workflows/ci.yml), mở lượt chạy của commit trên `main` và kiểm tra `Build and test` đạt.
2. Trong project Vercel, mở **Deployments** và kiểm tra cùng commit SHA có trạng thái **Ready** trong môi trường **Production**. Kiểm tra deployment đã được gắn domain `gathersignal.vercel.app`.
3. Kiểm tra trang chủ và [API health](https://gathersignal.vercel.app/api/health) trả HTTP 200.

Nếu Vercel không nhận commit, kiểm tra **Settings → Git** đã kết nối `Luongduytoan2006/GatherSignal` và **Settings → Environments → Production → Branch Tracking** là `main`. Nếu build lỗi, xem **Build Logs** của commit đó. Dữ liệu Postgres và cấu hình môi trường đặt trong Vercel, theo [hướng dẫn demo công khai](runbook.md#bản-demo-công-khai).
