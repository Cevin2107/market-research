# Trích OSM Việt Nam theo ngày

Nguồn [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam/), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Chọn ngày mà thư mục nguồn còn liệt kê cả PBF và MD5. Ngày tên tệp có thể khác thời điểm đồng bộ OSM trong header.

Chạy tại thư mục dự án với Python 3.11+. Bước trích hình học cần gói Python `osmium` 4.x và `shapely` 2.x trong môi trường riêng. Trên máy CEVIN-LAPTOP, môi trường cục bộ là Python 3.11.9 embeddable, osmium 4.4.0, Shapely 2.2.0, NumPy 2.3.5. Tệp `data/staging/geofabrik/py311/verified-sha256.json` ghi SHA-256 đã so với digest công bố của python.org và PyPI. Không cài vào Python hệ thống.

```powershell
$py = 'data/staging/geofabrik/py311/bin/python.exe'
& $py -B scripts/data/geofabrik_test.py -v
& $py -B scripts/data/geofabrik.py 2026-12-16 --verify-only
& $py -B scripts/data/geofabrik.py 2026-12-16 --offline
```

- Tải vào `data/staging/geofabrik/2026-12-16/`. Có thể đặt sẵn `vietnam-261216.osm.pbf` và `vietnam-261216.osm.pbf.md5` ở đó. Tệp đã có được kiểm lại. Tùy chọn `--sha256` ghim SHA-256 đã biết, nếu bỏ trống thì tính SHA-256 tại máy sau khi đối chiếu MD5. MD5 kiểm tra toàn vẹn truyền tải, không phải chữ ký.
- Mỗi lần chạy có thư mục riêng. Lỗi ghi `failure.json`. Chỉ khi có `manifest.json` mới có kết quả chờ kiểm duyệt. `verified.json` chỉ xác nhận tệp đầu vào. Không đưa cache, nhật ký, tệp tải dở hoặc kết quả chưa duyệt vào app.
- Mặt nạ là hợp 114 hình cấp xã GeoVN, gồm hai đặc khu và phần Hải Dương cũ. Ranh thành phố độc lập còn chênh với hợp hình xã. Cắt đường theo từng mã, bỏ đường chỉ tiếp xúc tại điểm và `area=yes`. Cùng way có thể xuất hiện ở hai tệp giáp ranh. Đếm toàn thành phố theo `roads_unique`, không cộng số đoạn. Các tệp chứa tối đa 1.000 đối tượng, cần đo thêm số byte và tốc độ trước khi gắn vào bộ tải.
- POI gồm node và diện tích do libosmium ghép được, một nhóm theo thứ tự amenity, shop, tourism. Điểm đại diện phải khớp duy nhất một đơn vị. Ưu tiên diện tích nếu node bên trong hoặc way thành viên cùng nhóm và cùng tên hay thiếu tên. Kiểm tra `review.json` trước khi sử dụng, đặc biệt với tên thiếu. Không phát hiện hết cơ sở trùng nằm ngoài nhau, tên khác nhau hoặc quan hệ OSM thiếu thành viên.
- Trạng thái `queried_in_country_extract` chỉ cho biết đã lọc trên bản trích. 0 là không tìm thấy theo bộ tag, chưa khẳng định độ phủ thực tế tại đảo và ven biên. Không suy ra số cơ sở thực tế. Không tự ghi đè pilot, không đổi manifest app.

Tệp `business-candidates.json` nằm riêng trong staging để đối chiếu nội bộ. Nguồn là node hoặc diện tích có tên mang tag công nghiệp, nhà máy, văn phòng công ty hay tên chứa cụm từ chỉ công ty. Tệp này có thể chứa khu công nghiệp, tên cũ hoặc điểm trùng. Không tự động coi bất kỳ ứng viên nào là pháp nhân. Không chuyển tệp này vào bản chạy thử.

Ngày 18/12/2026, lần đầu truy cập MD5 qua Python lỗi WinError 10013. Khi mạng khôi phục, đã đối chiếu [đường bao Geofabrik](https://download.geofabrik.de/asia/vietnam/vietnam.geojson) với hợp hình 114 đơn vị. Cả hai đặc khu nằm trong phạm vi trích. Tệp kiểm thử cục bộ chuyển đổi `osm-dong.osm` sang PBF để chạy lại pipeline và đọc từng tệp con. Tệp kiểm thử này giữ toàn bộ way gốc, không cắt theo cửa sổ pilot nên không dùng để thay số đếm pilot.

## Biên bản staging ngày 18/12/2026

Đã chạy 4/4 kiểm thử và lệnh `--offline` trên [PBF ngày 16/12](https://download.geofabrik.de/asia/vietnam/vietnam-261216.osm.pbf). Header OSM ghi 2026-12-16T21:21:18Z. Tệp dài 335.823.425 byte, khớp [MD5 công bố](https://download.geofabrik.de/asia/vietnam/vietnam-261216.osm.pbf.md5) `aaf74f5d08effd2d339c665270e5a56d`. SHA-256 tính tại máy là `305e3ffa8dee6cbc35b8926debe1d70632bac7406c6670e60e161449b74e4a35`. Kết quả lần này ở `data/staging/geofabrik/2026-12-16/run-2f4edfae47`.

| Lớp | Trước và sau khi cắt | Phân tệp và kiểm tra |
|---|---|---|
| Đường | 3.161.174 way ứng viên trong bản Việt Nam, 101.454 way trong mặt nạ, 103.602 phần theo đơn vị | 147 tệp, 56.318.486 byte, tệp lớn nhất 655.037 byte. Có kết quả ở 114/114 đơn vị. |
| Ngõ | 1.419 way có `service=alley`, 997 way bổ sung theo tên | 23.811 way `highway=service` thiếu hai căn cứ trên, không gán ngõ. |
| POI | 58.441 node hoặc diện tích ứng viên trong bản Việt Nam, 1.436 khớp một đơn vị, tách 3 node trùng khả nghi trong diện tích cùng nhóm, giữ 1.433 ở staging | 76 tệp, 492.674 byte. 76/114 đơn vị có kết quả, 38 đơn vị không thấy đối tượng theo 14 nhóm. |

Tất cả tệp con đã được đọc lại, kiểm SHA, hình học không rỗng, quan hệ mã và phép chứa hình học trong vùng đệm sai số số học 10⁻⁹ độ. Không sửa hình học nguồn. Tệp `review.json` lưu thêm 4 điểm đại diện không khớp duy nhất một vùng (3 POI và 1 ứng viên cơ sở). Không dùng ranh lớp thành phố đơn lẻ để ép các điểm vào xã.

Hậu kiểm trước khi ghép tìm được 8 cặp POI trùng nhóm, tên sau khi bỏ khoảng trắng hai đầu và chuyển chữ thường, cách nhau dưới 50 m theo khoảng cách phẳng xấp xỉ tại Hải Phòng. Trong số đó có 1 cặp node/way, 2 cặp way/way và 5 cặp node/node. Nếu tạm cách ly một phần tử mỗi cặp, còn 1.425 POI tại 76 đơn vị (947 node, 476 way và 2 relation). Giữ bản gốc để soát thủ công vì cùng tên không chứng minh cùng cơ sở. Xem manifest app cho số đã tích hợp.
