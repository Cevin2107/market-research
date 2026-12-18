# Sơ đồ màn hình

~~~mermaid
flowchart TD
  A[/Trang Market Research/] --> B[Khám phá bản đồ]
  A --> C[Nguồn và phạm vi dữ liệu]
  B --> D[Tìm kiếm khu vực / đối tượng]
  B --> E[Quản lý lớp và chú giải]
  B --> F[Chi tiết xã / POI / doanh nghiệp]
  C --> G[Thông tin nguồn và mốc từng lớp]
  C --> H[Giấy phép và giới hạn mẫu]
~~~

Đề xuất SPA với trang chính và panel nguồn; không cần tạo một route cho mỗi layer. Có thể dùng /sources nếu host xử lý route hoặc hash phù hợp; không quan trọng với MVP. Ưu tiên việc bản đồ, panel và tìm kiếm dùng cùng state. Dashboard độc lập, so sánh nâng cao, khoanh vùng tuỳ ý và xuất báo cáo phân tích là ứng viên sau mốc nghiệm thu sáu lớp, không mặc định phải có.

| Màn hình/vùng | Cần thể hiện | Trạng thái |
|---|---|---|
| Khám phá | Tìm kiếm, sáu toggle, chú giải, điều khiển zoom, diện tích bản đồ chính | Đang tải/lỗi SDK, sẵn sàng, nhỏ màn hình |
| Chi tiết | Địa bàn / đối tượng, nguồn và mốc, số liệu thiếu | Chưa chọn, đã chọn, nhãn mẫu |
| Nguồn | URL, snapshot, giấy phép, giới hạn và số bản ghi | Có/thiếu/lỗi theo lớp; vẫn đọc được khi map lỗi |

