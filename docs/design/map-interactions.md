# Tương tác bản đồ

## 1. Khởi tạo, tìm và xem chi tiết

```mermaid
flowchart TD
    A[Mở trang] --> B[Đọc manifest và trạng thái cấu hình]
    B --> C{WeMap sẵn sàng?}
    C -- Không --> D[Thông báo lỗi và giữ phần tra cứu dùng được]
    C -- Có --> E[Fit phạm vi Hải Phòng và nạp lớp mặc định]
    E --> F{Người dùng tìm, bấm bản đồ hoặc đổi lớp}
    F -- Tìm/chọn vùng --> G[Focus vào đúng vùng và hiện chi tiết]
    F -- Chọn điểm/cụm --> H[Hiện chi tiết điểm hoặc zoom cụm]
    F -- Đổi lớp/lọc --> I[Cập nhật lớp, chú giải và đếm phù hợp]
    I --> F
    H --> F
    G --> F
```

- **Khởi tạo:** chờ sự kiện load/style hợp lệ trước khi đăng ký layer. Phân biệt SDK nhận style (base map) và lớp dữ liệu đã đọc thành công; không dùng spinner vô hạn. Nút về toàn cảnh đưa camera về phạm vi bắt đầu, **không xóa bộ lọc**. “Đặt lại bộ lọc” là thao tác riêng.
- **Tìm kiếm hành chính:** so khớp mã hoặc tên chuẩn hóa không dấu (gồm đ/Đ), hiển thị tên Unicode gốc. Ưu tiên tên chính xác rồi tiền tố rồi khớp một phần; nêu loại xã/phường/đặc khu, tránh chỉ một chuỗi khi có tên gần nhau. Kết quả bị ẩn lớp wards vẫn có thể focus outline của đối tượng chọn, nhưng không tự bật toàn bộ lớp.
- **Chọn trên bản đồ:** ưu tiên điểm/cụm đang hiển thị, sau đó đến vùng; nếu nhiều điểm trùng vị trí, mở danh sách để chọn thay vì tự chọn ngẫu nhiên. Bấm nền trống có thể đóng chi tiết; không xóa bộ lọc hiển thị. Khi tắt lớp điểm đang mở, đóng phần chi tiết điểm và giữ camera.
- **Tương tác bản đồ mobile:** tap chọn, pinch để zoom, nút zoom có nhãn; không ép kéo sheet hoặc dùng hover. Khi có panel, fit camera theo phần bản đồ chưa che. Trên mobile ưu tiên mở chi tiết ở sheet thay vì popup nổi dài che khu vực.
- **Bộ lọc:** POI theo nhóm nếu nguồn phân loại được; doanh nghiệp theo tên/nhóm nếu dữ liệu có giá trị. Không xuất trường “ngành” suy diễn từ tên. Bộ lọc ngữ cảnh theo xã nếu có chỉ áp vào dữ liệu đã gắn mã/đối chiếu không gian.

## 2. Hành vi sáu lớp

| ID | Quy tắc hiển thị | Khi bật/tắt + zoom |
|---|---|---|
| province | Viền đậm, giữ đảo | Tắt riêng viền; không tắt cấp xã |
| wards | Viền mảnh; nhãn tên khi zoom hợp lý | Không ẩn màu population khi tắt; outline chọn có trạng thái riêng |
| roads | Phân loại nhánh/ngõ; tránh tô đậm đường nền trùng | Khi zoom thấp chỉ hiển thị lớp đường chính nếu có; ở zoom cao thêm nhánh/ngõ. “Tắt” chỉ tắt lớp dự án, không thay nền |
| poi | Chấm tròn/cụm có số | Truy vấn các lớp đang có dữ liệu; zoom cụm khi bấm hoặc mở danh sách |
| population | Fill cấp xã, viền chọn riêng | Hai chế độ đơn vị độc lập với công tắc wards; legend cố định theo tập dữ liệu/chỉ tiêu |
| companies | Biểu tượng vuông khác POI, cụm riêng | Xem trạng thái tọa độ, chưa định vị không render; không trộn số hiển thị với tổng doanh nghiệp |

Ngưỡng zoom cần hiệu chỉnh bằng dữ liệu thật. Kiểm tra hiển thị qua vùng đông điểm, khu đô thị Hải Dương cũ và cả đảo để không chọn hẳn ngưỡng chỉ theo một trung tâm.
