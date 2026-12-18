# Từ điển dữ liệu GIS

Các lớp nằm trong `data/processed/`. GeoJSON `FeatureCollection`, UTF-8, WGS 84 theo thứ tự **[kinh độ, vĩ độ]** (OGC:CRS84). Không dùng trường GeoJSON `crs` cũ; mã hệ tọa độ nằm trong manifest. ID cấp xã là chuỗi 5 số; lớp điểm/đường dẫn xuất OSM dùng `node/<id>` hoặc `way/<id>`. Các trường thiếu dữ liệu là `null` (ô trống ở CSV), không đặt giá trị 0 thay cho thiếu.

| Tệp | Hình học | Thuộc tính và ý nghĩa |
|---|---|---|
| `province.geojson` | Polygon/MultiPolygon | `province_code` (`31`), `name`, `area_km2` (diện tích hành chính, không đo từ polygon đơn giản hóa). |
| `wards.geojson` | Polygon/MultiPolygon | `ward_code`, `province_code`, `name`, `kind` (Xã/Phường/Đặc khu), `area_km2` (theo nguồn bảng hành chính). |
| `population.geojson`, `population.csv` | Cùng hình học với lớp wards (CSV không có hình học) | Trường của wards + `population` nguyên dương, `density_km2` người/km² = quy mô dân số / diện tích hành chính, `reference_year` 2025, `metric=quy_mo_dan_so_sap_xep`. Không trộn với dân số thường trú/dân số hiện tại hay phân bố từng hộ. |
| `roads.geojson` | LineString/MultiLineString | `highway` phân nhóm gốc OSM; `service`, `access`, `name` có thể thiếu; `is_tagged_alley=true` khi OSM gắn rõ `service=alley`. `source`, `coverage=sample`, `osm_url`. Không chứa mạng lưới định tuyến; 1 feature có thể có nhiều đoạn do cắt. |
| `poi.geojson` | Point | `name` có thể thiếu, `category` theo tag OSM, `ward_code` từ phép kiểm tra vị trí nằm trong polygon, `source`, `coverage`, `osm_url`. Polygon OSM lấy điểm bên trong, không phải GPS cổng ra vào. Chưa gom trùng ngữ nghĩa giữa node và công trình cùng tên; không dùng để suy ra số cơ sở chính thức. |
| `businesses.geojson` | Point | `name`, `address`, `address_source_url`, `ward_code`, `coordinate_method` (node OSM hoặc điểm đại diện bên trong polygon OSM), `verification` (`address_corroborated` hoặc `candidate`), `source`, `coverage`, `osm_url`. Địa chỉ công bố và tọa độ lấy từ hai nguồn khác nhau; không gắn nhãn GPS đã khảo sát. |
| `manifest.json` | Không có | Phạm vi, ngày hành chính, ngày tải OSM, `bounds` và `sample_bboxes` dạng [tây, nam, đông, bắc], số features theo lớp, tệp, mã nguồn/cấp độ bao phủ và SHA-256. |

`data/raw/company-address-candidates.csv` là hàng đợi kiểm chứng riêng, có `case_id`, tên, địa chỉ, `longitude`/`latitude` để trống, và URL trang nguồn. Không nhập các dòng này vào lớp điểm khi chưa có tọa độ kiểm chứng. `ward_code` của lớp điểm là kết quả ghép hình học để phân tích, không thay thế địa chỉ pháp lý.

Khuyến nghị trình bày: “Chưa thu thập tại khu vực này” đối với lớp mẫu ngoài các ô tải, không hiển thị “0 doanh nghiệp/POI”. Tách biểu đồ quy mô dân số (người) và mật độ (người/km²); không cộng mật độ giữa các đơn vị.
