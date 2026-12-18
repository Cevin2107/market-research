# Giao diện phục vụ dữ liệu

## MVP: tài nguyên tĩnh, không phải REST API đã triển khai
- GET <base>/data/manifest.json: JSON quản lý release hiện tại. Base là base URL do host cấp, không cứng hoá “/” nếu app nằm dưới thư mục con.
- GET <base>/data/<tệp từ manifest>: GeoJSON theo RFC 7946, UTF-8. Không ghép URL từ input tìm kiếm. Trình duyệt chỉ đọc file từ danh sách đã kiểm tra.
- Không cần POST, tài khoản người dùng hoặc BYO token cho khách. Style/bản đồ nền dùng giao diện của SDK WeMap, không phải endpoint nội bộ của dự án.

## Contract cần chốt giữa đội app và data
- Manifest: schema_version, release_id (có thể tạo từ snapshot), province_code = “31”, sources (URL, snapshot, attribution, license/terms), layers gồm sáu ID province, wards, roads, poi, population, companies. Mỗi mục có path, geometry_type, count, coverage, nguồn tham chiếu, hạn chế; sample có footprint nếu có. Chốt một adapter nếu manifest của pipeline hiện tại dùng tên trường khác; không duy trì hai ID cho cùng lớp.
- coverage là full (trong phạm vi nguồn đã mô tả), sample, hoặc unavailable. Trạng thái tải UI độc lập: idle, loading, ready, empty, error. Dataset tồn tại nhưng chưa được tải không có nghĩa dữ liệu thiếu; lỗi tải không hiển thị số 0.
- Feature ID ổn định; mã tỉnh/xã chuỗi; thuộc tính không biết là null. Phần tử Point theo [lng,lat]; layer population gồm số dân tham chiếu theo phường/xã và mốc nguồn (hoặc bảng số ghép bằng mã khi triển khai); không coi diện tích hình học là số diện tích công bố.
- Khi có 404/cấu trúc sai của một tệp, giữ các lớp khác, ghi lỗi tên layer và cho thử lại. Lỗi manifest phải hiện trạng thái bao quát, không tự điền số liệu. Không gọi live geocoding in-bulk từ trình duyệt. Dùng hashed assets hoặc URL release để tránh trộn tệp thuộc hai snapshot.

### Adapter cho gói dữ liệu bàn giao
Bản ngoại tuyến v1 trong `data/processed/manifest.json` có trường `version`, `province_code`, `admin_effective_date`, `osm_snapshot_date`, `sample_bboxes` và `layers` dạng đối tượng. Từng lớp có `file`, `count`, `coverage`, `sha256` và `source_ids`. Giải URL `file` tương đối từ URL manifest (không từ URL trang), lấy nguồn theo registry, lưu nguyên mã nguồn gốc.

| Gói hiện tại | Mô hình runtime/UI |
|---|---|
| `businesses` hoặc `companies` tham chiếu `businesses.geojson` | ID `companies` duy nhất; không tạo hai toggle |
| `post_merger_snapshot` | Nhãn “Mốc sắp xếp 2025”, không phải dữ liệu hiện thời hay địa giới pháp lý có xác nhận |
| `pilot` + `sample_bboxes` | Nhãn “Dữ liệu thí điểm”; không hiện số 0 toàn thành phố ở vùng chưa phủ |
| Định dạng không hỗ trợ hoặc cả hai khóa doanh nghiệp cùng xuất hiện | Lỗi hợp đồng; không đoán, không đếm trùng |

Tên file có thể khác ID. `population.geojson` là bản ghép sẵn của giai đoạn chuẩn bị; khi code, có thể dùng chung source polygon cho hai lớp nhưng hai toggle vẫn độc lập.

## Endpoint ứng viên nếu cần dịch vụ thật
GET /api/v1/features?layer=poi&bbox=minLng,minLat,maxLng,maxLat&limit=…&cursor=… ; GET /api/v1/wards/{code}/summary; GET /tiles/{layer}/{z}/{x}/{y}.mvt. Chưa có API thật. Nếu triển khai: validate bounds/range, giới hạn phạm vi/kết quả, projection do server kiểm soát, cache theo release và báo mốc/phạm vi nguồn. Chuẩn hoá payload lỗi, không lộ stack trace hoặc token; không bịa chỉ số thị trường khi filter không đủ độ phủ.

