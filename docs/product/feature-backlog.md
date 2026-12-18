# Feature backlog

**P0** bắt buộc cho bài tập; **P1** nâng chất lượng nếu không đẩy lùi P0; **P2** có yêu cầu mới mới xem xét. Tất cả mục dưới đây là kế hoạch, không đánh dấu hoàn thành từ bản tài liệu.

| ID | Ưu tiên / mốc | Hạng mục | Phụ thuộc | Xong khi |
|---|---|---|---|---|
| F-01 | P0 / M1 | Hợp đồng lớp + nguồn + kiểm dữ liệu | Chốt tên ID và nguồn theo mốc | AC-07, AC-09 |
| F-02 | P0 / M1 | Khởi tạo WeMap, xử lý token và lỗi WebGL | Token hợp lệ cho phiên live | AC-01, AC-11 |
| F-03 | P0 / M1 | Địa giới + 114 đơn vị + dân số, tìm và chi tiết vùng | F-01, F-02 | AC-02, AC-04 |
| F-04 | P0 / M2 | Điều khiển 6 lớp và chú giải độc lập | F-02, manifest | AC-03 |
| F-05 | P0 / M2 | Đường phân cấp và POI thí điểm, lọc/cụm | Mẫu dữ liệu thực và attribution | AC-05, AC-08 |
| F-06 | P0 / M2 | Điểm doanh nghiệp thí điểm và mức xác minh | Địa chỉ và nguồn tọa độ | AC-06, AC-08 |
| F-07 | P0 / M2 | Mobile, bàn phím, không che attribution | Luồng trên desktop | AC-10 |
| F-08 | P0 / M3 | Kiểm thử, hướng dẫn giao dữ liệu, demo trung thực | F-01…07 | AC-01…12 có kết quả |
| F-09 | P1 | So sánh 2–3 xã/phường, chỉ số/nguồn cạnh nhau | F-03, cùng mốc | Số liệu trùng panel; không so lệch mốc mà không cảnh báo |
| F-10 | P1 | Link lưu vùng, zoom và bộ lọc (không chứa token) | F-04…07 | Tải lại giữ đúng trạng thái; tham số sai không làm app lỗi |
| F-11 | P1 | Mở rộng mẫu địa bàn và tổng hợp độ phủ | Có nguồn hợp lệ, đủ năng lực QA | Báo cả phạm vi cũ/mới, không mặc định 100% |
| F-12 | P2 | Vector tiles hoặc backend dữ liệu; hồ sơ đầu tư; báo cáo PDF | Đo hiệu năng và có yêu cầu sử dụng | Chỉ chốt phạm vi sau khi có bằng chứng nhu cầu |

**Định nghĩa hoàn thành cho từng mục:** kiểm thử đầu vào/đầu ra theo tiêu chí; đã ghi nguồn và hạn chế; không có dữ liệu mẫu không nhãn; mô tả cách chạy; độ phủ dữ liệu và trạng thái WeMap công bố riêng.
