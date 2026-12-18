# Mô hình dữ liệu: logic trước, triển khai DB sau

MVP không tạo database trực tuyến. Sơ đồ là quan hệ logic vào ETL/manifest và là ứng viên nếu thật sự chuyển sang PostGIS.

~~~mermaid
erDiagram
  PROVINCE ||--o{ WARD : contains
  WARD ||--o{ POPULATION_OBSERVATION : measures
  WARD o|--o{ POI : located_in
  COMPANY ||--o{ COMPANY_SITE : operates
  WARD o|--o{ COMPANY_SITE : located_in
  SOURCE_SNAPSHOT ||--o{ POPULATION_OBSERVATION : documents
  SOURCE_SNAPSHOT ||--o{ ROAD : documents
  SOURCE_SNAPSHOT ||--o{ POI : documents
  SOURCE_SNAPSHOT ||--o{ COMPANY_SITE : documents
~~~

| Thực thể | Khóa / thuộc tính chính | Ràng buộc |
|---|---|---|
| PROVINCE | province_code, name, geometry | Chuỗi mã 2 ký tự; mã 31; Polygon/MultiPolygon |
| WARD | ward_code, province_code, name, kind, area_km2, geometry | Chuỗi 5 ký tự; Xã/Phường/Đặc khu; diện tích dương nếu có |
| POPULATION_OBSERVATION | ward_code, source_id, reference_date_or_year, metric, population | Duy nhất theo mã/mốc/chỉ tiêu/nguồn; không âm; null nếu thiếu; chỉ dẫn xuất mật độ nếu có diện tích dương |
| ROAD | road_feature_id, osm_type, osm_id, highway, service, name, geometry | LineString/MultiLineString; giữ ngõ không tên; một đường có thể qua nhiều xã |
| POI | poi_id, source_id, name, category, ward_code?, geometry | Point; lưu nguồn/toạ độ dẫn xuất; chống trùng; biên hoặc xung đột không ép ghép xã |
| COMPANY | company_id, registry_id?, legal_name | Không thu điện thoại cá nhân; không bịa mã đăng ký |
| COMPANY_SITE | site_id, company_id, address, ward_code?, geometry?, location_method, precision, verification, source_id | Phân biệt trụ sở/chi nhánh; điểm null chưa lên lớp; tránh ghép mất chi nhánh |
| SOURCE_SNAPSHOT | source_id, url, fetched_at, reference_period, attribution, license, coverage | Ghi giải thích nguồn thứ cấp, phạm vi và giới hạn |

Với PostGIS nếu mở rộng: Geometry SRID 4326, GiST trên geometry, B-tree trên mã, loại và ngày; dùng phép không gian nhất quán (ví dụ điểm giáp ranh có thể khớp nhiều polygon, cần báo mơ hồ), dùng phép đo geodesic hoặc hệ chiếu phù hợp khi tính độ dài/diện tích. Không dùng độ vuông của WGS84 làm km². Lưu nguyên giá trị diện tích nguồn nếu mục tiêu là đối chiếu số liệu công bố.

