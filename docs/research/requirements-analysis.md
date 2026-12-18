# Phân tích đề bài

| Mã | Yêu cầu bắt buộc | Đầu ra kiểm tra được ở giai đoạn Development |
|---|---|---|
| R01 | Một tỉnh/thành trong 34 đơn vị | Phạm vi cố định Hải Phòng mới; có vùng Hải Dương cũ và hai đặc khu. |
| R02 | Địa giới thành phố | Polygon/MultiPolygon 31 hiển thị đúng. |
| R03 | Xã/phường/đặc khu | 114 mã duy nhất, mở được chi tiết mỗi đơn vị. |
| R04 | Đường, phố, ngõ/ngách | Có một lớp riêng, thang zoom và phân lớp đường; kiểm ngõ thực tế; nói rõ thiếu trong nguồn. |
| R05 | POI | Lớp điểm riêng, lọc loại, có nguồn và vùng phủ. |
| R06 | Dân số cấp xã | 114 kết quả ghép mã, thể hiện chú giải có đơn vị và mốc. |
| R07 | Doanh nghiệp có tọa độ | Danh sách kiểm tra địa chỉ và nguồn điểm, hiện rõ loại vị trí và độ tin cậy; không gán tâm xã. |
| R08 | Hiển thị bằng WeMap SDK | Kiểm chứng live bằng token được cấp: bản đồ và sáu công tắc riêng, không thay SDK. |

**Nghiệm thu dữ liệu không đồng nghĩa nghiệm thu giao diện.** R04–R05 cần trích xuất phạm vi toàn thành phố từ nguồn đã chọn và đo chênh lệch độ phủ, không cần tuyên bố OSM chứa mọi đối tượng ngoài đời. R07 chưa có danh mục mở đầy đủ kèm tọa độ được xác minh; trình rõ mẫu, mẫu số và phần bỏ trống; xác nhận kỳ vọng độ bao phủ với giảng viên trước khi chốt bản nộp. Backend/login, vùng đẳng thời, chấm điểm điểm đặt cửa hàng và dự báo sức mua không phải yêu cầu gốc.
