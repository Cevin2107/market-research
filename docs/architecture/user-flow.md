# Luồng người dùng

~~~mermaid
flowchart TD
  A[Mở bản đồ Hải Phòng] --> B{Bản đồ nền sẵn sàng?}
  B -->|Có| C[Xem toàn thành phố và chú giải]
  B -->|Không| X[Báo lỗi WeMap; nguồn và bảng vẫn truy cập]
  C --> D[Tìm hoặc chọn xã/phường/đặc khu]
  D --> E[Fit bounds và mở chi tiết khu vực]
  E --> F[Bật dân số, đường, POI, doanh nghiệp theo nhu cầu]
  F --> G[Lọc danh mục hoặc chọn đối tượng]
  G --> H[Đọc chi tiết, mốc, nguồn và độ phủ]
  H --> I[Đặt lại bản đồ hoặc đổi địa bàn]
  X --> I
~~~

- Luồng demo: tìm không dấu “Hai Duong”, xem dân số/diện tích và nguồn 2025; bật POI/doanh nghiệp, đọc rõ số lượng là mẫu; đổi sang một đặc khu để kiểm khả năng di chuyển bản đồ.
- Toggle sáu lớp độc lập. Khi đổi lọc, panel và bản đồ cùng cập nhật; nếu không có điểm trong phạm vi mẫu thì nhãn “không có trong dữ liệu đang xem”, không suy ra địa bàn không có doanh nghiệp.
- Trên mobile mở bottom sheet theo yêu cầu, cuộn trong bảng, không che attribution. Quay lại từ một popup về danh sách và khôi phục focus; cho phép đóng qua bàn phím.
- Nếu dữ liệu một lớp lỗi, cho thử lại lớp đó và giữ ngữ cảnh tìm kiếm; nếu mạng/tile lỗi thì giữ danh mục nguồn và chi tiết đã nạp.

