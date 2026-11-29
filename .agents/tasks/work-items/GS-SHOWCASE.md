# GS-SHOWCASE · CI/CD và cộng đồng Luma mô phỏng
Owner Điều phối. Reviewer CI/CD và đối chiếu Luma.
## Nghiệm thu
Push main chạy CI và tạo deploy production tự động. Postgres có sự kiện dựa trên trang công khai, nhiều hồ sơ hư cấu và danh sách đăng ký, điểm có thể đối chiếu. Chạy seed lần hai giữ số liệu.
## Phạm vi và dữ liệu
Chỉ lấy tiêu đề, lịch, địa điểm và nguồn Luma công khai. Hồ sơ, đăng ký, điểm và lượt đến do seed tạo, có nhãn mô phỏng trên giao diện. Seed đặt ID riêng, không ghi lên Luma, không tạo khóa API hay quyền đặc biệt cho tài khoản seed. CI sử dụng database thử cô lập. Production dùng secret do Vercel lưu.
## Log
Vercel CLI xác nhận GitHub repo đã kết nối với project gathersignal. Dịch vụ Gemini vẫn chờ key Free Tier.

- Đã seed 4 sự kiện và 94 hồ sơ demo, có 6 builder nổi bật. Tạo 114 đăng ký duyệt, 15 đang chờ, 7 đã hủy và 37 check-in. Seed lần hai xác nhận đã nạp.
