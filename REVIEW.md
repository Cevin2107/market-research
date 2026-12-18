# Rà soát tổng thể trước Development

| Điểm phải thống nhất | Kết luận vòng rà soát |
|---|---|
| Đề bài ↔ hợp đồng ↔ màn hình | Có sáu lớp, mỗi lớp có công tắc riêng. ID sản phẩm là companies. Manifest pilot dùng businesses, adapter dự kiến chuyển đúng một lần; không có lớp thứ bảy. |
| Phạm vi | Là TP Hải Phòng mới, đủ danh mục 114 đơn vị (gồm 2 đặc khu). Không ghép dân số bằng tên hoặc dùng bản đồ huyện cũ. |
| Chất lượng dữ liệu | 114/114 mã ghép được. Polygon thành phố và hợp polygon cấp xã không khít; hợp polygon cấp xã có khoảng 44,61 km² nằm ngoài polygon thành phố và polygon thành phố có khoảng 52,98 km² nằm ngoài hợp polygon cấp xã (EPSG:6933). Đây là hai phần chênh hình học theo hai hướng, không phải diện tích pháp lý hoặc một chỉ tiêu thực tế của Hải Phòng. |
| Tính khả thi | Kiến trúc static-first cho MVP; chỉ bật phương án tiles/PostGIS sau test dung lượng/độ trễ. Tài liệu API/ERD là thiết kế, chưa phải dịch vụ. |
| Nghiệm thu | Kế hoạch test dữ liệu có kiểm mã, chiều tọa độ, validity và mẫu. Kiểm thử app/WeMap trực tiếp cần thực hiện sau khi được duyệt và có token; không tính giả lập là pass. |
| Tiến độ | Dừng sau giai đoạn 6. Dùng Astra 6.3 · High cho tác nhân code sau khi Quân duyệt, không đổi model trái yêu cầu. |

## Ba mục nên duyệt

1. **Phạm vi MVP:** map-first, tìm/xem khu vực, bật/tắt 6 lớp, lọc POI/doanh nghiệp, đọc dân số/mật độ có nguồn. Chưa ưu tiên vẽ vùng và chấm điểm “tiềm năng”.
2. **Tiêu chuẩn dữ liệu bản nộp:** cần nguồn đường/POI toàn Hải Phòng trong phạm vi dữ liệu OSM, bộ ranh thống nhất và tiêu chí mẫu doanh nghiệp rõ ràng với giảng viên. Nếu không có danh mục tọa độ toàn diện, nói rõ loại doanh nghiệp, vùng và số bản ghi được xác minh.
3. **Điều kiện mở Development:** Quân duyệt tài liệu; nhóm có cách cấu hình token WeMap hợp lệ; làm spike chứng minh nền + overlay trước khi mở rộng code. Không cần gửi token trong chat.

## Kết luận tự rà soát

- **Duyệt được như pilot nội bộ**, nếu hiển thị đúng nhãn mẫu và vùng phủ. Giao diện dùng [Atlas sáng](docs/design/DESIGN-SYSTEM.md); tiêu chí tách rõ ngoài vùng khảo sát, khảo sát một phần, và khảo sát nhưng lọc ra 0 điểm. Không chấm điểm khu vực dựa trên mẫu.
- **Cổng phát hành/phân tích chính thức:** GIS đối chiếu hai cấp ranh giới cùng phiên bản và có căn cứ về quyền tái sử dụng/phát hành; ghi tiêu chí và ngưỡng QA topology độc lập với số đã đo, duyệt trước khi chạy lại. Không lấy 44,61/52,98 km² làm ngưỡng chấp nhận; nếu chưa đạt hoặc chưa có quyền, chỉ giữ pilot nội bộ, không công bố hay phân tích diện tích/mật độ từ polygon đó như số chính thức.
- **CSV gốc tách riêng:** `HaiPhong_114_2025.csv` có 114 dòng, 113 ô dân số có giá trị và một ô trống. Tổng 113 giá trị là 4.598.931 người, không phải tổng toàn thành phố. Không suy ra số còn thiếu bằng phép trừ hoặc thay bằng 0; không trộn với bộ theo mã nếu chưa xác minh nguồn, mốc và khóa. Tệp gốc được giữ nguyên.
- **Cổng bắt đầu Development:** Quân duyệt phạm vi và giới hạn của bộ dữ liệu. Spike WeMap chỉ thực hiện sau khi được duyệt, theo điều kiện token/origin hợp lệ; vẫn chưa có app hoặc kiểm thử live trong giai đoạn 1–6.
- **Quy tắc footprint:** BBOX là cửa sổ truy vấn OSM, không phải vùng đã khảo sát xác minh. Lớp doanh nghiệp chỉ báo số “trong mẫu” vì chưa có vùng phủ tin cậy. Một địa chỉ đối chiếu được không biến tọa độ đại diện thành tọa độ đã xác minh.
