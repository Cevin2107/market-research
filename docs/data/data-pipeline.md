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
