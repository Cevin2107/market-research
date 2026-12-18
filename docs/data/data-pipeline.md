# Quy trình tạo lại dữ liệu

## Bản pilot có sẵn

Không cần gọi mạng để tạo lại dữ liệu đã đóng gói. Cần Python **3.10+** có binding **`osgeo` (GDAL + GEOS)**. Đã chạy bằng `/usr/bin/python3` và GDAL 3.10.3. Ubuntu/WSL có thể cài `python3-gdal`; Windows native dùng môi trường conda-forge có GDAL hoặc QGIS Python, tránh cài pip GDAL lệch phiên bản thư viện hệ thống. Gói không chứa token, cấu hình tài khoản hay ứng dụng web.

Từ thư mục gốc gói (bash hoặc WSL):

```bash
/usr/bin/python3 scripts/data/build_pilot.py \
  --raw data/raw --population data/raw/population-haiphong-source.csv \
  --osm data/raw/osm-*.osm --out data/processed
/usr/bin/python3 scripts/data/verify_pilot.py data/processed
```

Nếu chạy PowerShell, đưa **cả bốn đường dẫn** tệp `osm-an-phong.osm`, `osm-dong.osm`, `osm-tay.osm`, `osm-tu-minh.osm` sau `--osm` thay dấu `*`. Chỉ dùng tham số `--source-date` khi đã ghi lại ngày lấy tệp thực tế. Không đổi bản chất số liệu dân số bằng cách chỉnh ngày tải.

1. **Chốt gói nguồn.** Lọc tỉnh 31 tại bước nhập, chốt 114 mã độc nhất. `snapshot-checksums.json` lưu URL các ô OSM và hàm băm trước/sau thu nhỏ. XML quy gọn chỉ giữ đối tượng và nút hình học cần thiết, bỏ tên tài khoản OSM, UID, changeset, điện thoại, giờ mở cửa và tag không dùng. Không gói tệp toàn quốc hoặc bản PDF nguồn.
2. **Chuẩn hóa hành chính.** Chụp riêng ranh tỉnh và 114 geometry cấp xã, giữ nguyên thứ tự tọa độ lon/lat. Ghép dân số bằng mã, kiểm soát thiếu/trùng, tạo GeoJSON + CSV. Mật độ dùng diện tích trong bảng, không dùng diện tích đo trên hình đơn giản.
3. **Lọc lớp OSM.** Đường cắt bên trong ô lấy mẫu và polygon thành phố, gom theo OSM ID. POI chọn node và way polygon của danh mục đã mô tả, bỏ quan hệ multipolygon ở pilot; trên way diện tích dùng điểm đại diện nằm bên trong. Điểm công ty có tên, giữ tọa độ node hoặc đại diện đa giác toàn phần; một điểm đại diện có thể nằm ngay ngoài ô tải vì đa giác doanh nghiệp cắt mép ô. Mỗi điểm được ghép cấp xã nếu khớp đúng một polygon.
4. **Kiểm soát phát hành.** Tạo manifest, đếm features, kiểm SHA và QA. Giữ geometry nguồn để truy vết; nếu thay phiên bản không sửa chắp vá từng xã cho khít. Đối chiếu bản đồ chính thống, ưu tiên bộ tỉnh và xã cùng mốc/sản phẩm trước khi dùng cho phân tích giao ranh chính thức.

## Từ pilot đến đủ lớp cho toàn thành phố

- **Đường/POI:** lấy một bản PBF Việt Nam hoàn chỉnh có ngày và nguồn tải rõ ràng, ghi SHA; cắt với `osmium extract -p province.geojson -s complete_ways`, rồi dùng GDAL/QGIS/PyOsmium để lọc và cắt đường/xử lý các polygon, relation, điểm theo phạm vi sau sáp nhập. Nếu độ phủ ven biển khác phiên bản hành chính, xác minh và ghi ngoại lệ trước khi cắt. Lọc đường/ngõ theo mục đích, giữ `service=alley`, không suy diễn mọi đường `service` là ngõ, không trộn POI có tên giống nhau nếu chưa xét vị trí. Tách hạ tầng, cơ sở giáo dục, y tế, chợ/bán lẻ, dịch vụ, du lịch; có báo cáo thiếu dữ liệu theo địa bàn.
- **Doanh nghiệp:** ưu tiên địa chỉ hoạt động công khai có lô/đường/số nhà từ HEZA, cổng doanh nghiệp và website chính thức. Chuẩn hóa địa chỉ cũ → mới theo nghị quyết; không tự chọn xã khi địa bàn cũ bị chia. Lưu mã định danh doanh nghiệp nếu công khai, và khóa riêng cơ sở/chi nhánh. Mỗi tọa độ phải ghi cách lấy, ngày, độ tin cậy (điểm công trình, địa chỉ, cổng/khu chung, chưa xác định). Chỉ gửi địa chỉ doanh nghiệp công khai cho dịch vụ geocode phù hợp điều khoản; không dùng tâm xã/KCN để giả tọa độ công ty. So khớp không gian, kiểm điểm trùng từ trả kết quả cùng một tâm và duyệt tay mẫu hai vùng Hải Phòng/Hải Dương cũ. Không gọi ba điểm pilot là toàn bộ doanh nghiệp.
- **Khi sẵn sàng tích hợp:** giữ nguyên schema, dùng WeMap GL JS để hiển thị, còn ETL chạy ngoài web. Không bắt frontend tải PBF hay quét toàn nguồn. Lớp đường tải theo mức zoom/ô phủ hoặc dùng vector tiles khi GeoJSON lớn. POI và công ty nên gom cụm; chỉ tính số lượng/ranking trong phạm vi đã thu thập và luôn hiện nguồn.

## Lớp tổng quan đường chính toàn thành phố

`node scripts/data/roads-overview.mjs` trích đường motorway→tertiary (và nhánh nối) từ các shard đường theo xã của bản phát hành đang dùng, làm tròn tọa độ 5 chữ số thập phân (~1 m), ghi `data/processed/roads-overview/roads-main.geojson` và `manifest.json` (profile `hp-roads-overview-1`, SHA-256 của manifest cha, revision, số đoạn, bytes, sha256, ODbL). Không sửa manifest bản phát hành. `--check` dựng lại và so khớp từng byte; `npm run check:data` và `npm run build` đều gọi kiểm tra này, build chỉ chép tệp khi manifest cha khớp. Hiện có 6.677 đoạn ở 114 đơn vị, 2,93 MB (≈0,42 MB gzip). Trình duyệt chỉ tải khi bật lớp Đường; lỗi tệp này không ảnh hưởng đường theo xã.

## Bổ sung tiện ích và doanh nghiệp từ OSM Overpass (hp-osm-20261218-1218)

`scripts/data/osm1218.mjs`, chạy bằng Node, không cần osmium/GDAL.

1. `node scripts/data/osm1218.mjs fetch`: mỗi xã một truy vấn Overpass theo bbox của polygon xã (nới 0,002°), `out tags center;`. Thử overpass-api.de trước, mirror maps.mail.ru khi máy chủ chính quá tải (502/504); nghỉ ≥ 6 s giữa hai truy vấn của cùng một luồng, tối đa 2 luồng. Bbox lỗi nhiều lần được chia 4 (tối thiểu 0,01°). User-Agent chung `atlas-market-research/0.1`. Phản hồi thô lưu ở `data/staging/osm1218/raw/` (gitignore), `fetch-log.json` ghi bbox, endpoint, `osm_base`, số phần tử, bytes, SHA-256. Có thể chạy lại để tiếp tục.
2. `node scripts/data/osm1218.mjs build`: đọc lại đúng các tệp đã ghi SHA, hợp các phần tử theo `type/id`, lấy tọa độ node hoặc tâm bbox của way/relation (`osm_polygon_center`), bỏ điểm ngoài `bounds`, gán `ward_code` bằng point-in-polygon tự viết (ray casting, có lỗ) trên `wards.geojson`; điểm không thuộc xã nào hoặc thuộc nhiều xã bị loại và được đếm. Không tạo điểm tâm xã.
   - **POI**: amenity/shop/tourism/leisure/healthcare, điểm dừng xe buýt, ga, cơ quan hành chính có tên → `category` theo bảng nhãn `groups` trong `src/domain.js` (shop lạ → `other_shop`). Bỏ ID đã có trong bản cha (kể cả `alternate_osm_ids` và các ID bị giữ lại ở `OSM_FULL.poi_review`), bỏ điểm cùng tên NFC chữ thường trong 50 m với POI cùng nhóm hoặc điểm Overture. Điểm không tên chỉ nhận ở nhóm có ý nghĩa đếm (không nhận bãi đỗ, sân, sân chơi, cửa hàng khác không tên…), gắn `unnamed: true`.
   - **Doanh nghiệp** (điểm cơ sở, không phải pháp nhân): office có tên (trừ cơ quan nhà nước, hội, NGO), craft có tên, `man_made=works`, `industrial=*`, `landuse=industrial` có tên, shop hoặc amenity thương mại có `brand`/`operator`, tên bắt đầu "Công ty/Cty". Loại trạm biến áp, công trình điện, trạm bơm, nghĩa trang, UBND, đài PTTH, kho bạc… Bỏ ID/liên kết đã có và trùng tên trong 100 m. Trường giữ lại: `name`, `category`, `address` (ghép từ `addr:*`), `brand`, `operator`, `coordinate_method`, `osm_url`, `verification: osm_candidate`, `operating_status: unknown`, `position_note`. Không giữ điện thoại, email, website, `contact:*`. Khi cùng đối tượng OSM là POI thì `related_poi_id` trỏ tới POI và dùng đúng tọa độ của POI.
   - Ghi `data/processed/osm1218/`: sao nguyên tỉnh, xã, dân số, shard đường, `overture.geojson`, `sites-cdla.geojson`, giấy phép; `poi.geojson`/`businesses.geojson` = tệp của bản cha (giữ nguyên thứ tự) + điểm mới sắp theo mã xã, ID. `coverage-114.csv` (BOM UTF-8) rà từng xã: POI trước/sau theo 9 nhóm lớn, doanh nghiệp trước/sau, ghi chú xã còn 0/ít. Manifest: `revision.parent` = SHA-256 manifest sites1136, `sources.OSM_OVERPASS_1218` (URL, osm_base, SHA từng phản hồi, quy tắc, số loại theo lý do).
3. `node scripts/data/osm1218.mjs --check` (và `npm run check:data`): `check1218` trong `scripts/data/local.mjs` kiểm cha, 4 lớp giữ nguyên, SHA/bytes, tiền tố cũ giữ nguyên, ID không trùng, tọa độ trong `bounds`, `ward_code` đúng bằng PIP độc lập (`intersects` của check.mjs), không khóa/giá trị dạng điện thoại/email, liên kết POI, `coverage_by_ward` và `categories` tính lại. Khi có `data/staging/osm1218/` thì dựng lại và so từng byte.
4. `node scripts/data/roads-overview.mjs` để tổng quan đường trỏ tới manifest mới, rồi `npm run build` (ưu tiên osm1218; `--sites1136` để lùi về bản trước, build bỏ qua tổng quan đường nếu manifest cha không khớp).

### Ghi chú cột `coverage-114.csv` (osm1218)
- `poi_before`/`poi_after` và 9 nhóm lớn tính **cả điểm Overture đang chờ duyệt** (`overture.geojson`), không chỉ `poi.geojson`; vì vậy 38/114 dòng lớn hơn số đếm riêng `poi.geojson`.
- `businesses_*` là số bản ghi có trong lớp. `0` ở đây nghĩa là "không có bản ghi"; trong manifest các đơn vị này là `null` ("chưa khảo sát"). Không đọc `0` thành "xã không có doanh nghiệp".
