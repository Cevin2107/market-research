# Kiến trúc tổng thể

## Quyết định đề xuất để duyệt
Bản đầu chạy **static-first**: TypeScript + Vite (giữ stack nếu repo đích đã có), WeMap GL JS, ảnh chụp dữ liệu GeoJSON/CSV phát hành cùng manifest. Batch ETL chạy riêng, không để trình duyệt truy vấn danh bạ doanh nghiệp hoặc OpenStreetMap lúc người dùng mở bản đồ. Chưa cần tài khoản, API nghiệp vụ hay DB trực tuyến trong MVP. Static-first là lựa chọn kiến trúc, không phải xác nhận app đã được làm.

~~~mermaid
flowchart LR
  N[Nguồn hành chính / dân số / OSM / danh bạ] --> E[ETL ngoại tuyến]
  E --> Q{Kiểm tra geometry, mã, nguồn và độ phủ}
  Q -->|Đạt phạm vi đã công bố| S[Phiên bản dữ liệu + manifest]
  Q -->|Không đạt| R[Báo lỗi; giữ phiên bản đã duyệt]
  S --> L[Bộ tải và kiểm tra dữ liệu]
  L --> A[WeMap adapter]
  L --> X[Tìm / lọc / thống kê theo khu vực]
  A --> U[Bản đồ và chi tiết]
  X --> U
  W[Dịch vụ bản đồ nền WeMap] --> A
~~~

## Ranh giới module
- Data ETL: giữ dữ liệu gốc riêng; phát hành tệp có phiên bản, provenance và QA; không ghi đè raw; không đóng gói dữ liệu cá nhân.
- Runtime loader: kiểm tra schema và kết quả HTTP, tải theo lớp, hỗ trợ thử lại từng lớp, cache theo bản phát hành. Manifest dùng sáu ID ổn định: province, wards, roads, poi, population, companies.
- Domain: tách tìm kiếm tiếng Việt, lọc và phép đếm khỏi SDK. Điểm chưa định vị không đi vào bản đồ; số đếm của mẫu không phải tổng điều tra.
- Map adapter: khởi tạo một instance, nạp source/layer sau khi bản đồ sẵn sàng, đăng ký/huỷ listener, cập nhật visibility và filter, giữ attribution. Lớp dân số có thể dùng cùng hình học cấp xã nhưng vẫn có toggle riêng.
- UI: sidebar/bottom sheet, tìm kiếm, legend, thông tin đối tượng, bảng nguồn; mobile không che điều khiển và attribution.

## Điều kiện mở rộng
Chỉ đi từ GeoJSON sang tiles cho lớp dày khi profiling cho thấy tải/parse hoặc vẽ vượt ngân sách sau khi đã lazy-load, nén và giảm dữ liệu hợp lệ theo zoom. Điều kiện chuyển sang PostGIS là cần truy vấn không gian theo vùng tuỳ ý/dữ liệu cập nhật thường xuyên hoặc static không đạt phép đo; nếu chưa cần, giữ schema logic, không tạo dịch vụ dư thừa.

## Phụ thuộc và an toàn
Tài liệu chính thức [WeMap GL JS Guide](https://docs.wemap.asia/web-sdk/guides) mô tả access token, style của WeMap, WGS84 theo thứ tự kinh độ/vĩ độ và việc thêm layer khi map đã load. Token phía client phải đúng loại dùng công khai theo chính sách nhà cung cấp; dùng hạn chế domain nếu có, để placeholder trong mẫu cấu hình, không commit bí mật. Không có token hoặc WebGL thì báo đúng trạng thái; vẫn xem danh mục/nguồn nếu nạp được, không render bản đồ khác để coi như đã đạt đề.

