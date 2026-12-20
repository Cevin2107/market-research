# Tiến độ · Market Research Hải Phòng

## Hồ sơ trước phê duyệt

1. Nghiên cứu: đã phân tích yêu cầu, nguồn, rủi ro và hướng tích hợp.
2. Dữ liệu: đã kiểm ranh giới/mã và dân số 114 đơn vị; có pilot đường, POI, DN. Địa giới nguồn cộng đồng còn sai lệch topology giữa hai cấp; xem data-quality-report.
3. PRD: phạm vi Must/Should/Could/Won’t và tiêu chí nghiệm thu.
4. Hệ thống: thiết kế static-first, hợp đồng manifest, lộ trình tăng quy mô.
5. UI/UX: bố cục desktop/mobile và giao diện lỗi, chưa lập trình.
6. Luật agent: AGENTS.md, backlog, mốc và kế hoạch test.
7. Quân đã duyệt phát triển và kiểm thử cục bộ sau rà soát. Phạm vi không gồm push, deploy, dịch vụ trả phí hoặc công khai dữ liệu.

## Development local · 18/12/2026 · phê duyệt riêng của Quân

- M0. CEVIN-LAPTOP, D:\Code\Market Research, PowerShell, Node 24.11.1, npm 11.6.2. Đã đọc hướng dẫn và hồ sơ. Kiểm tra ghi bằng việc tạo src/ và tests/. git status xác nhận không có repository, không khởi tạo Git. SHA-256 CSV gốc 3591400BC30BFE98BCAECE790F860FD62074F561CAA23EE25EDB77FA4D60707A. Không phát hành.
- M1. npm ping bị EACCES nên dùng ES modules trình duyệt + Node tích hợp, giữ một lockfile bằng npm install --offline --package-lock-only. node --test tests/domain.test.mjs đạt 4/4 nhóm (manifest, tra cứu, mật độ/phân lớp, đếm theo mẫu). Chưa kiểm WeMap live vì không thấy token. Tiếp theo ghép giao diện, adapter và kiểm định dữ liệu trước build.

- M2. Giao diện Atlas, 6 công tắc, bộ lọc POI và doanh nghiệp, bảng tra cứu, panel, nguồn, chú giải, WeMap GL JS và các trạng thái lỗi đã ghép. npm run build đạt, npm test đạt 17/17, gồm 8 bài kiểm hợp đồng adapter. node scripts/serve.mjs trả HTTP 200 trên 127.0.0.1:4173. Không dùng SDK thay thế. npm run check:data kiểm SHA 7 nguồn + 6 lớp, 114 mã, 166 điểm. Python thiếu osgeo nên chưa chạy lại kiểm topology GEOS. Cần kiểm trình duyệt và WeMap live riêng.

## M3 · 18/12/2026 · Mở rộng dữ liệu cục bộ

- Cevin-LAPTOP, D:\Code\Market Research. Không có .git. Node 24.11.1. npm.cmd test 20/20, npm.cmd run check:data kiểm 7 SHA nguồn, 1.518 đối tượng pilot. Đã sao lưu data/staging/pilot-v1, bỏ qua .qa. SHA-256 HaiPhong_114_2025.csv vẫn là 3591400bc30bfe98bcaece790f860fd62074f561caa23ee25edb77fa4d60707a.
- python scripts/data/admin_audit.py kiểm 114 khóa với phụ lục QĐ 19, 114 dòng DBND, 281 vòng và 8.155 cạnh. 5 lệch dân số, 1 ô dân số trống, 2 lệch diện tích và 1 tên khác, tổng 8 đơn vị có lưu ý. Bảy đơn vị chênh số có tài liệu địa phương hỗ trợ số app, riêng Kiến Thụy là đề án tháng 4. Xem data/staging/admin/audit.json từng mã. Không ép số hoặc hình học. Hai SHA GeoVN và SHA bảng xa.csv tải lại qua GitHub trùng original_sha256.
- python scripts/data/osm_audit.py đối chiếu XML pilot 1.123 way, 65 ngõ theo tag, thêm 44 theo tên, 313 đường dịch vụ chưa đủ căn cứ. 166 POI còn 163, 12 cặp gần cần xem xét, không tự gộp khác tên. 10 mã giao cửa sổ, 6 có điểm, 4 có 0 kết quả trong mẫu, 104 ngoài mẫu dùng null. Xem data/staging/osm/.
- Ban đầu curl (7) HTTP 000 tới Geofabrik, HEZA, CDN Hải Phòng, OSM Planet và Overpass status. Sau khi máy kết nối lại, Node fetch nhận HTTP 200 MD5, PDF và workbook. Không truy vấn hàng loạt Overpass. Lượt tải PBF được tiếp tục bằng bốn phần HTTP 206 không chồng lấn, xác thực ETag và MD5 trước khi xử lý.
- python -X utf8 scripts/data/business-heza.py, node scripts/data/business-screen.mjs, node scripts/data/business-fetch.mjs và Python riêng chạy scripts/data/business-projection.py. HEZA 197.398 byte, 715 dòng không có cột tọa độ, 637 dòng gom 633 nhóm tham chiếu, 74 thiếu tên và 4 cần đọc riêng. Không đếm dự án thành pháp nhân. Workbook và hàng đợi chỉ ở staging, không phân phối. Mười dòng địa chỉ công nghiệp nguồn khác giữ riêng, không cộng dồn.
- python -X utf8 scripts/data/check-stations.py và node scripts/data/facilities.mjs. PDF gốc 21 trang, kiểm 88 dòng mục I, ba dòng 24/38/66 cần soát chữ, không dùng. Chín cơ sở có điểm GEM và địa chỉ trùng địa bàn. Không dùng tọa độ trạm làm tọa độ cơ sở. HTML của GEM trả 403 khi tải trực tiếp, chỉ dùng trường đã trích qua web và hash trường, không dùng hash trang lỗi. Đã kiểm thêm ba đa giác cơ sở, hai tọa độ cảng và hai điểm OSM. Giữ ngoài lớp mới điểm Đá mài vì địa chỉ công bố và vị trí OSM khác phường. Chưa xác minh thực địa.

## M4 · 18/12/2026 · Xác nhận dữ liệu đang chạy

Phiên PowerShell 7.7 trên CEVIN-LAPTOP tại `D:\Code\Market Research` đã đối chiếu dữ liệu trước khi sửa UI. Node 24.11.1. Baseline `npm test` đạt 25/25, exit 0. Không chạy lại khai thác dữ liệu. Bảng sau đối chiếu manifest local v2 `hp-local-2` và bản build. Cột độ phủ đếm đơn vị có đối tượng trong lớp.

| Lớp | Đã có | Độ phủ | Giới hạn và phần chưa làm |
|---|---|---|---|
| Địa giới thành phố | 1 hình GeoVN sau sáp nhập | Hải Phòng gồm cả Hải Dương cũ và các đảo | Theo EPSG:6933, phần hợp xã ngoài hình thành phố 44,609 km² và phần thành phố ngoài hợp xã 52,984 km². Chưa điều chỉnh hay chứng nhận pháp lý. |
| Xã, phường, đặc khu | 67 xã, 45 phường, 2 đặc khu | 114/114 mã | Ranh tham khảo mốc 01/07/2025. Chưa đối chiếu với bộ hình chính thức đồng phiên bản. |
| Đường và ngõ | 101.454 way OSM riêng biệt, 103.602 phần theo địa bàn | 114/114 | 1.419 way có service=alley, 997 thêm theo tên. 23.811 đường dịch vụ thiếu căn cứ không gán ngõ. Chưa xác minh thực địa. |
| Điểm tiện ích | 14 nhóm, 1.436 → 1.433 → 1.425 sau sàng lọc vùng và gần trùng | 76/114 có điểm, 38 có 0 kết quả trong bản trích | 947 node, 476 way, 2 relation. Tám ứng viên gần trùng được giữ riêng. Nguồn có thể thiếu và còn trùng cơ sở ngoài quy tắc. |
| Dân số | 4.664.124 người tại mốc sắp xếp 2025 | 114/114 | Mật độ tính theo diện tích hành chính. Giữ lưu ý đối chiếu tại tám đơn vị ở M3. Chưa có số dân hiện tại. |
| Doanh nghiệp | 26 điểm mẫu với nguồn và ghi chú vị trí | 18/114, 96 ngoài mẫu được ghi chưa khảo sát | Chưa kiểm GPS thực địa. HEZA ghi “No License Provided”, chỉ tham chiếu nội bộ, không phục vụ workbook hay các dòng chưa định vị, không đồng nhất dự án và pháp nhân. |

Bản trích [Geofabrik Việt Nam 16/12/2026](https://download.geofabrik.de/asia/vietnam/vietnam-261216.osm.pbf) ghi mốc OSM 21:21:18 UTC. © OpenStreetMap contributors, ODbL 1.0. Phạm vi tệp bao trùm hợp ranh 114 đơn vị. Số đối tượng phụ thuộc đóng góp và bộ lọc, chưa kiểm kê đầy đủ. Xem `sources`, `layers` và `coverage_by_ward` trong `data/processed/local/manifest.json`. Bạch Long Vĩ có 76 way, 0 tiện ích trong bản trích và doanh nghiệp chưa khảo sát.

- SHA-256 manifest v2 trong local và dist trước và sau build cùng là `a3db5755f6077333e61d6e59444795198c88bc25a711f45596a7ac86a710c3fc`. SHA-256 CSV gốc khớp M3. Giữ pilot, nguồn, dữ liệu và thư mục `.qa`.
- Bản chạy dùng 147 tệp đường của 114 mã, tổng 56.318.486 byte, lớn nhất 655.037 byte theo `layers.roads.by_ward`. Các tổng trung gian trong `qa` thuộc bước staging. Loader kiểm SHA từng tệp, chỉ nhận đủ bộ cho mã đang chọn.

## M5 · 18/12/2026 · Atlas lấy bản đồ làm trung tâm

- Tách Danh mục khỏi bản đồ. Sáu lớp có lọc, thông tin nguồn, phạm vi, mốc và chú giải. Bảng cạnh bản đồ trên desktop và một bảng trượt thu gọn được trên mobile. Nhấn `/` để tìm, dùng mũi tên và Enter để chọn, Escape hoặc nút đóng trả focus. Chọn có chủ ý mới đưa vùng vào khung, kéo dừng chuyển động.
- Khi chưa kết nối WeMap, Canvas vẽ GeoJSON v2, ghi rõ “Xem trước GeoJSON”, có Cách bật, thước tỉ lệ và ô Bạch Long Vĩ tỉ lệ riêng. Canvas dùng tọa độ thực, không có nền hoặc dịch vụ WeMap. Chuyển bảng 230 ms, lớp và chú giải 150 ms, camera khi chọn 250 ms trên preview và 240 ms trong adapter. Giảm chuyển động bỏ hiệu ứng. Không thêm thư viện.

### Kiểm tra SDK tách biệt với đăng nhập và bản đồ live

`node tests/sdk-check.mjs` trên Chrome 159.0.8154.59 kiểm riêng `loadSDK()`. JS và CSS từ unpkg, phiên bản `wemap-gl-js@0.0.4` ghim SRI SHA-384, cùng HTTP 200. Đọc được 301 quy tắc CSS. Kiểm tra `typeof wemapgl.Map === "function"` và 7 phương thức trên prototype đạt. [Log SDK](../data/staging/atlas-sdk/sdk-1797560513513.json). Chỉ cho phép hai tệp SDK. Ca này không truyền token và không gọi `new wemapgl.Map`.

Chưa có token. Chưa nghiệm thu xác thực, WebGL, tải style/tiles, attribution thực tế, hiển thị sáu lớp và thao tác trên WeMap live. Các bài kiểm adapter dùng mô phỏng. Ảnh và ca Chrome của ứng dụng bên dưới đều là bản xem trước GeoJSON.

### Kết quả chạy trên bản v2 đã sửa

| Lệnh PowerShell qua npm.cmd hoặc node | Exit | Kết quả cuối |
|---|---:|---|
| `npm test` | 0 | 28/28, không bỏ qua. Gồm 11 bài adapter và 3 bài bổ sung so với baseline. |
| `npm run check:data` | 0 | Kiểm pilot 7 nguồn, 6 lớp và v2 gồm 114 đơn vị, 101.454 way, 1.425 POI, 26 điểm mẫu. Không chạy lại GEOS trong lượt UI. |
| `npm run build` | 0 | Chọn local v2, sáu lớp. Ước tính gzip ban đầu 204.781 byte, loại trừ đường, tài liệu và SDK. |
| `npm run test:browser` | 0 | Chrome headless 159.0.8154.59, 27 mục kiểm tra, 20 ảnh. SHA-256 của 8 tệp giao diện phục vụ qua HTTP khớp src, manifest khớp local. Không có ngoại lệ JS hay yêu cầu ngoài loopback từ ứng dụng. |
| `node tests/sdk-check.mjs` | 0 | Tải SDK và kiểm tra hàm Map trước token. |

- Ba khung Chrome 1440×900, 390×844 và 360×800 đều qua thao tác bàn phím, Danh mục, tìm `Hai Duong`, chọn bằng Enter, mở chi tiết mã 10525 với 51.522 người. Kiểm tra pixel viền teal và 25 đỉnh trong tầm nhìn, không bị bảng che. Kiểm đóng, phục hồi focus, thu gọn trên hai khung nhỏ, chế độ giảm chuyển động ở cả ba. Đây là kích thước mô phỏng trên Chrome Windows, chưa thử máy điện thoại vật lý.
- Sáu công tắc không đổi camera. Chuyển tổng dân số và mật độ làm đổi ảnh Canvas cùng đơn vị/ngưỡng chú giải. Có kiểm lọc đường/ngõ, POI, Hồng Phát, nguồn và Bạch Long Vĩ. Trên desktop kiểm 404 POI rồi thử lại, kéo tay ngắt camera và đổi nhanh khi yêu cầu trước bị giữ.
- Không gọi tệp đường khi mở trang hay khi bật đường mà chưa chọn vùng. Mỗi kích thước chỉ gọi `10525-roads-0.geojson` cho Hải Dương. Khi giữ phản hồi 10525 rồi chọn Cát Hải, chỉ nạp hai phần của 11914 cho lần chọn sau, giữ đúng 1.259 way. Lỗi 404 phần thứ hai mã 11560 không hiển thị dữ liệu dở dang, thử lại nạp đủ hai phần. Các URL dữ liệu nội bộ, tệp đường tổng và mã lạ đều bị chặn.
- Lần kiểm SDK mặc định ban đầu timeout `Runtime.enable` (exit 1, [log](../data/staging/atlas-sdk/sdk-1797560498518.json)). Ca đạt dùng `QA_CHROME_NO_SANDBOX=1` cho tiến trình Chrome riêng với profile tách biệt. Chỉ đặt biến cho lượt kiểm. Không thay cấu hình Chrome cá nhân. Bộ kiểm Atlas cũng dùng tùy chọn này với profile riêng, chặn mạng ngoài và không token.
- Lượt Chrome đầu lỗi bộ ghi motion, đã sửa khởi tạo. Bộ kiểm từng bắt được sai khác SHA khi chưa build lại CSS. Một số lượt tuần tự bị công cụ chặn kết nối telemetry Visual Studio và không có kết quả đầy đủ. Lượt cuối chạy ba profile song song với npm offline, chặn kết nối ngoài loopback. Cảnh báo cấu hình npm `http-proxy` không ảnh hưởng exit. Không tính các lượt dở dang là đạt.

### Bằng chứng nghiệm thu

Thư mục gốc `D:\Code\Market Research\data\staging\atlas-qa\`. Ảnh trước nằm trong `before\`. Ảnh sau và [report.json](../data/staging/atlas-qa/run-20261218023059068/report.json) nằm trong `run-20261218023059068\`. Đã đối chiếu SHA-256 của cả 20 PNG với log.

| Chrome | Trước | Atlas mới | Hải Dương | Thu gọn | Chú giải | Giảm chuyển động |
|---|---|---|---|---|---|---|
| 1440×900 | [atlas-1440.png](../data/staging/atlas-qa/before/atlas-1440.png) | [atlas-1440.png](../data/staging/atlas-qa/run-20261218023059068/atlas-1440.png) | [detail-1440.png](../data/staging/atlas-qa/run-20261218023059068/detail-1440.png) | Chỉ mobile | [legend-1440.png](../data/staging/atlas-qa/run-20261218023059068/legend-1440.png) | [reduced-1440.png](../data/staging/atlas-qa/run-20261218023059068/reduced-1440.png) |
| 390×844 | [atlas-390.png](../data/staging/atlas-qa/before/atlas-390.png) | [atlas-390.png](../data/staging/atlas-qa/run-20261218023059068/atlas-390.png) | [detail-390.png](../data/staging/atlas-qa/run-20261218023059068/detail-390.png) | [compact-390.png](../data/staging/atlas-qa/run-20261218023059068/compact-390.png) | [legend-390.png](../data/staging/atlas-qa/run-20261218023059068/legend-390.png) | [reduced-390.png](../data/staging/atlas-qa/run-20261218023059068/reduced-390.png) |
| 360×800 | [atlas-360.png](../data/staging/atlas-qa/before/atlas-360.png) | [atlas-360.png](../data/staging/atlas-qa/run-20261218023059068/atlas-360.png) | [detail-360.png](../data/staging/atlas-qa/run-20261218023059068/detail-360.png) | [compact-360.png](../data/staging/atlas-qa/run-20261218023059068/compact-360.png) | [legend-360.png](../data/staging/atlas-qa/run-20261218023059068/legend-360.png) | [reduced-360.png](../data/staging/atlas-qa/run-20261218023059068/reduced-360.png) |

Cùng thư mục có ảnh `directory-*.png` và `hong-phat-*.png`. Không thay đổi `.qa`, không phát hành. Bước còn lại khi có token trình duyệt hợp lệ là kiểm riêng WeMap live.


## M6 · 18/12/2026 · hp-verified-20261218

Đã xác nhận CEVIN-LAPTOP, PowerShell 7.7, D:\Code\Market Research. Sáu luồng Astra 6.3 low làm độc lập, hai luồng cho doanh nghiệp. [Manifest bản tích hợp](../data/processed/verified/manifest.json) dùng schema v2 và trường revision. SHA-256 adf15a79174e5e9fb326c1fa0fc49a0f656652441eaf7a0105d15191914ae01b khớp dist. Chỉ dùng nội bộ. [Độ phủ 114 mã](../data/staging/verified/coverage-114.csv) và [chỉ mục SHA](../data/staging/verified/index.json). Ô trống là thiếu tham chiếu gắn được mã hoặc chưa khảo sát. 0 chỉ kết quả phép trích hoặc số tăng bằng 0.

| Lớp | V2 → tích hợp | Phạm vi và giới hạn |
|---|---:|---|
| Địa giới thành phố | 1 → 1 | GeoVN tham khảo, 35 đơn vị vượt ranh. Hai phần lệch 44,609 và 52,984 km². bandoso.haiphong.gov.vn lỗi UNABLE_TO_VERIFY_LEAF_SIGNATURE cả với Node --use-system-ca. |
| Cấp xã | 114 → 114 | 67 xã, 45 phường, 2 đặc khu. Năm biến thể tên GeoVN. Không sửa hình hoặc mã. |
| Đường | 101.454 → 101.454 way | 114/114. Kiểm hình học, SHA và mã 147 phần tải, 103.602 bản ghi cắt, 2.090 way qua nhiều đơn vị. |
| POI | 1.425 → 1.502 (+77) | 76/114 có điểm, 38 có 0 trong bản trích. 18 nhóm. |
| Dân số | 4.664.124 → 4.664.124 | 114/114 mốc sắp xếp 2025. Giữ tám lưu ý M3. |
| Doanh nghiệp | 26 → 30 (+4) | Từ 18 lên 19 đơn vị, 95 chưa khảo sát. Điểm cơ sở mẫu, chưa xác nhận pháp nhân, GPS hay hoạt động. |

### Nguồn và kiểm định

Các đường dẫn dưới đây tính từ data/staging/verified/. Không phát hành workbook, dữ liệu liên hệ hoặc hàng đợi nội bộ. Tệp nguồn tải nguyên bản chỉ lưu staging, báo cáo đối chiếu không trích thông tin cá nhân.

- heza/summary.json và heza/private-heza-pending.json ghi 715 dòng HEZA 2025, 710 có chữ ở cột dự án, 641 có tên tổ chức, 607 nhãn khác nhau, 633 nhóm tham chiếu và 78 dòng cần tách. 8/26 điểm gốc khớp tên 12 nhóm, chưa chứng minh đồng nhất cơ sở. Không lấy tọa độ từ HEZA.
- companies/audit.json đối chiếu 306 ứng viên OSM với danh sách thành phố. Hai luồng tìm trùng ba cơ sở, chỉ tính một lần. Trong năm ứng viên mới, giữ riêng Haengsung vì chỉ có node địa chỉ. Giữ bốn điểm bên trong đa giác có tên, Poyun và Ford ở tây, LS Vina và Damen Sông Cấm ở đông. Ford chỉ có địa chỉ cấp phường, Hồng Bàng của LS Vina có thể chỉ quận cũ. Tọa độ từ hình OSM, không dùng tâm hành chính. Không phát hành danh sách gốc. audit.json của luồng ứng viên tính cả năm, kết quả cuối theo revision.audit.businesses.
- amenities/qa.json dùng PBF ở M4. 112 đối tượng → 111 sau lọc ban đầu → 77 sau kiểm tên, vị trí, chồng điểm/vùng và nhãn không phù hợp. Thêm 37 mầm non, 27 cao đẳng/đào tạo nghề, 12 đại học, 1 nha khoa. Giữ riêng hai ca chồng khuôn viên Xi Măng và Dewey. ID giữ lại và lý do loại trong revision.audit.poi.
- markets/audit.json có 352 dòng, 111 địa bàn, 29/51 POI chợ khớp tên và đơn vị ở mức ứng viên. Tệp ghi 31/03/2026, tiêu đề bảng tháng 4. Bản tải ban đầu chưa xác minh TLS, đã tải độc lập bằng Node HTTPS kiểm chứng chứng chỉ, HTTP 200 và khớp SHA trong markets/https-check.json. Dòng 332 và 334 Trạm Bóng cũ/mới tại Trường Tân không đưa vào bản đồ. Chưa có điểm mới sau chuyển tháng 6. Không có POI chợ trong v2 tại mã 11065.
- reference-audit.json lưu URL, ngày, SHA, phạm vi và so khớp nội bộ. Bốn bảng giáo dục 2025–2026 có 1.044 dòng mầm non, 484 tiểu học, 443 THCS và 129 THPT. Lần lượt 21, 48, 40, 30 ID OSM ứng viên. Tên xã có dấu và loại đơn vị được giữ để phân biệt Cẩm Giang 10888 và Cẩm Giàng 10903. Hai bảng KCB và BHYT mỗi bảng 600 dòng, mỗi bảng 537 dòng gắn được một địa bàn mới và 36 ID OSM ứng viên. Không cộng dồn hai bảng. Bảng tây 1.000 dòng địa chỉ cũ chưa ghép. Các kết quả chỉ so khớp, không suy ra điểm mới hoặc độ phủ tuyệt đối.
- roads/report.json và roads/wards.csv kiểm 64 mã phía tây, 48 phía đông theo ngưỡng mã 11311, riêng 2 đặc khu. Số phần cắt 51.580, 50.687, 1.335. Có bằng chứng ngõ ở 47 mã. Toàn bộ 1.419 way có tag và 997 thêm theo tên, 23.811 service thiếu bằng chứng vẫn là đường dịch vụ.
- admin/comparison.json tách CSDL 31/08/2025 mới có dẫn chứng Hà Bắc 36.246 so với quy mô sắp xếp 36.429. Dân số trung bình 2025 của thành phố 4.149.871 được lưu riêng, không phân bổ cho xã. Không thay tổng sắp xếp.

### Lệnh và trạng thái QA

- npm run check:data exit 0, kiểm pilot, local v2 và verified. npm test exit 0, 29/29 gồm kiểm giữ nguyên bản ghi cũ, phép ghép không gian và loader. npm run build exit 0, 209.905 byte ước tính gzip ban đầu trừ đường, SDK và tài liệu.
- npm run test:browser exit 1 với Chrome 159.0.8154.59 và sandbox bật. [Log Chrome](../data/staging/atlas-qa/run-20261218024549080/report.json) ghi noSandbox false, cả ba phiên timeout Runtime.enable trước khi chạy UI. Chrome chẩn đoán riêng với profile tạm báo GPU process exit -1073741790 rồi GPU process isn't usable. Không tắt sandbox. Chưa xác minh lại ảnh, thao tác hoặc motion trên bản mới, không dùng ảnh cũ làm bằng chứng. WeMap live chưa kiểm. Sau khi bổ sung tài liệu nguồn đã build lại, đối chiếu đủ 8 SHA giao diện và manifest với log.
- node tests/release-http.mjs exit 0, [log HTTP](../data/staging/verified/http.json). Máy chủ thật trên loopback với loader và hàm dựng view, 18 nhóm, tìm Hải Dương, dân số, chú giải, trạng thái chưa khảo sát, 404 đường dẫn nội bộ. Ban đầu không tải đường, sau chọn chỉ 10525-roads-0.geojson, 414 way. Không thay thế kiểm trình duyệt.
- Tạo lại từ staging bằng node scripts/data/verified.mjs, python -X utf8 scripts/data/reference-audit.py và python -X utf8 scripts/data/coverage.py. Bản mặc định ở data/processed/verified/, ứng dụng ở dist/. Rollback bằng npm run build -- --v2 rồi npm start. Trở về bản tích hợp bằng npm run build. Giữ CSV, data/processed/local/, pilot, .qa và các ảnh M5. Không push hay deploy.

## M7 · 18/12/2026 · Lượt 10:11 · hp-coverage-20261218-1011

Đã xác nhận CEVIN-LAPTOP và D:\Code\Market Research trước khi ghi. Dùng đầu vào có sẵn, không tải lại PBF. [Manifest](../data/processed/coverage1011/manifest.json) có SHA-256 fcc329f48c5b37bbe97a91fb058eb479c7d49e6270c2b61086c50c79bcc3ba8c. Build mặc định từ data/processed/coverage1011/ vào dist/, chỉ phục vụ loopback nội bộ. [Bảng 114 mã](../data/staging/coverage1011/wards.csv) có số trước và sau, đếm phần đường theo địa bàn, cột population biểu thị số bản ghi. Ô trống cơ sở là ngoài mẫu. Cấp thành phố giữ một hình dùng chung, không nhân theo 114 mã.

| Lớp | Trước → sau | Phạm vi và giới hạn |
|---|---:|---|
| Thành phố | 1 → 1 | GeoVN tham khảo, giữ chênh topology M6 |
| Cấp xã | 114 → 114 | 67 xã, 45 phường, 2 đặc khu |
| Đường/ngõ | 101.454 → 101.454 way | 114/114, 147 tệp tải theo mã, giữ SHA |
| POI | 1.502 → 2.799 (+1.297) | 76 → 89 với OSM → 113/114 với mẫu Overture, 70 nhóm |
| Quy mô sắp xếp 2025 | 4.664.124 → 4.664.124 | 114/114 mã, giữ nguyên thời điểm |
| Cơ sở | 30 → 128 (+98) | 19 → 34/114, 80 đơn vị chưa khảo sát |

### Nguồn, hạn chế và quyết định ghép

- [QA OSM](../data/staging/coverage1011/osm-qa.json). SHA-256 đầu vào 6cc3b1a04dd9bd5f09e47c0a6b512ba25f5c7ac1ecdeb421210994d091f1a789. Nhận đủ 1.120 ID theo thứ tự đầu vào. Giữ 1.502 điểm gốc và ID, thêm ghi công trên từng điểm. Hợp Tiến 10615 có một điểm OSM. © OpenStreetMap contributors, Geofabrik 16/12/2026, ODbL 1.0. Tệp poi.geojson chỉ chứa OSM.
- ZIP Overture SHA-256 80a07aa960b0ebccad36200b99591b90ecbd1d49ded15fc1ba9790e2c4f46e39. Đã đọc README, kiểm 6/6 mục SHA256SUMS. Overture Places 2026-12-16.0, Meta và Microsoft, CDLA-Permissive-2.0 kèm nguyên văn. Tách overture.geojson và chỉ ghép khi tải đủ, kiểm SHA cả hai. [Quyết định từng ID giữ ngoài](../data/staging/coverage1011/poi-audit.json). Trong cùng mã, ưu tiên OSM, so tên chuẩn hóa trong 200 m, tên bao nhau cùng nhóm dưới 60 m, alias đã rà dưới 100 m. Giữ ngoài 3 trường hợp Nhương Kiên và Gốm Chu Đậu nghi trùng, 2 địa điểm khác loại chung tọa độ. 182 → 177 ứng viên từ 36 đơn vị, giữ UUID gốc. Không đưa profile, liên hệ hay bảng nguồn vào app. Không dùng mẫu chọn lọc để xếp hạng. Bạch Long Vĩ 11948 có 0 trong OSM và chưa có mẫu Overture đạt tiêu chí.
- [QA cơ sở](../data/staging/coverage1011/biz/audit.json). SHA-256 gói 90 điểm 05d309693773448c5f8efabb7cee4b8a4fccedc8b2737f049f728ef1d005acff. ZIP 10 điểm dd03fe70c5fbd3943c860fd5919f97b97e542e3652321f9959725b760b7e8241. Giữ nguyên 30 bản ghi cũ. 90 + 10 trừ hai trùng Đông Lập và Giày Cẩm Bình nâng bằng chứng tại chỗ. Phần tăng gồm 88 điểm OSM, 6 điểm OSM đối chiếu và 4 lô có hồ sơ hoạt động trước đây (2016, 2022, 2024, một chưa rõ năm). Không xác nhận pháp nhân hay đang hoạt động. Không ghim 1.293 hồ sơ đăng ký tháng 6/2026 tại 104 địa bàn. Không phân phối công khai.
- Kiểm duy nhất một địa bàn mỗi điểm, ID, tọa độ, nhóm, nguồn và tổng từng mã. Tái lập từ staging bằng node scripts/data/coverage-poi.mjs rồi node scripts/data/release1011.mjs. File merge.py nằm trong data/staging/coverage1011/biz/. Giữ SHA nguồn CSV và hai manifest cũ. Quay lại hp-verified-20261218 bằng npm run build -- --verified, v2 bằng npm run build -- --v2. Khởi động lại npm start sau khi chuyển. Không thay SDK, CSS, camera, đường, .qa hay ảnh M5.

### Kiểm thử

| Lệnh | Exit | Kết quả |
|---|---:|---|
| npm test | 0 | 31/31. Có kiểm 404 giả lập, retry OSM, Overture và phần đường thứ hai, không chấp nhận kết quả thiếu |
| npm run check:data | 0 | Pilot, v2, verified và bản mới qua kiểm |
| npm run build | 0 | 278.747 byte gzip ước tính ban đầu, trừ SDK, đường và tài liệu |
| node tests/release-http.mjs | 0 | [HTTP loopback](../data/staging/coverage1011/http.json), 70 nhóm, tìm Hải Dương, không eager roads, chỉ 10525-roads-0.geojson khi chọn, staging và đường tổng 404 |
| npm run test:browser | 1 | [Log Chrome](../data/staging/atlas-qa/run-20261218032837752/report.json), 159.0.8154.59, noSandbox false. Cả ba phiên timeout Runtime.enable sau khi đối chiếu SHA và chặn dữ liệu riêng |

Chưa chạy được thao tác Chrome desktop 1440×900, mobile 390×844 và 360×800, reduced motion, 404/retry trong trình duyệt. Không hạ sandbox hay dùng lại ảnh cũ để kết luận. WeMap live chưa xác nhận. Sau cập nhật tài liệu đã build lại và so SHA tám tệp UI cùng manifest với log Chrome.

## M8 · 18/12/2026 · Lượt 10:43 · hp-sites-20261218-1043

Đã kiểm CEVIN-LAPTOP, PowerShell và D:\Code\Market Research. [Manifest](../data/processed/sites1043/manifest.json) SHA-256 cc3f016046ac5cef0edd7e128a64a1e3aa9b583ae2a1856d5b3baaf53c100075 khớp bản chạy dist/data. Bản cha 10:11 vẫn là fcc329f48c5b37bbe97a91fb058eb479c7d49e6270c2b61086c50c79bcc3ba8c. CSV gốc giữ SHA ở M3. Dùng nội bộ, không phát hành lại. Build mặc định lấy data/processed/sites1043/. Rollback 10:11 bằng npm run build -- --coverage1011, giữ --verified và --v2. Khởi động lại npm start sau khi chuyển.

| Lớp | Trước → sau | Phạm vi |
|---|---:|---|
| Địa giới thành phố | 1 → 1 | Giữ hình GeoVN |
| Xã, phường và đặc khu | 114 → 114 | 114 mã |
| Đường | 101.454 → 101.454 way | 114/114, giữ 147 tệp theo khu vực |
| POI | 2.799 → 2.799 | 113/114, giữ nguyên cả hai tệp |
| Dân số | 4.664.124 → 4.664.124 | 114/114, mốc sắp xếp 2025 |
| Điểm cơ sở | 128 → 139 | 34 → 44/114, còn 70 đơn vị chưa có mẫu |

[coverage-114.csv](../data/staging/sites1043/coverage-114.csv) ghi đủ 114 mã, ô trống ở cột before hoặc after là chưa có mẫu. [qa.json](../data/staging/sites1043/qa.json) ghi khoảng cách tới cơ sở gần nhất, ID, kiểm tên chuẩn hóa, liên kết POI, loại và địa bàn. Mười đơn vị lần đầu có mẫu gồm phường Hải Dương, xã Nam Sách, xã Trần Phú, xã Cẩm Giàng, xã Mao Điền, xã Bình Giang, xã Nguyên Giáp, xã Nam Thanh Miện, xã An Quang và phường Dương Kinh.

### Staging và bản phục vụ

- Ba đầu vào khớp SHA-256. [Kiểm thửa](../data/staging/sites1043/parcels.json) lưu SHA của hai ZIP và GeoJSON, diện tích và khoảng cách tới biên theo EPSG:9209. Mỗi điểm nằm trong đúng một đơn vị, không trùng ID, tên hay vị trí với 128 điểm gốc. Ngưỡng kiểm gần 100 m áp dụng cho lần bổ sung này. Dainty & Gemmy ở B2 cách Poyun khoảng 260 m, điểm Poyun nằm ngoài thửa. Unitedtex tại Linh Khê, Trần Phú. An Phát Xanh tại thửa 99, Nam Sách. Mốc hoạt động 2025, 2024, 2025 chỉ có giá trị lịch sử.
- businesses.geojson gồm 128 bản ghi cũ giữ nguyên cộng 3 điểm thửa và 4 điểm OSM ODbL (PVOIL Nguyên Giáp, Hoa Mai, Hoa Phượng 8, BIDV Trần Hưng Đạo). BIDV là điểm tòa nhà. Giữ related_poi_id. sites-cdla.geojson gồm 3 cửa hàng Điện máy XANH của cùng một mạng lưới, Microsoft, giữ existing_poi_id và 1 điểm Meta Hồng Trí. Overture Places 2026-12-16.0, CDLA-Permissive-2.0. 7 liên kết khớp ID, mã và tọa độ. Tổng gộp theo liên kết 2.799 + 139 − 7 = 2.931 bản ghi, không suy ra số pháp nhân. Cả 11 điểm có operating_status unknown.
- [Kiểm Hồng Trí](../data/staging/sites1043/hongtri/audit.json) lưu URL và SHA hai hồ sơ tải được. GERS 1993a028-5e9e-4b2a-b878-faf6558f928d của Meta khớp tọa độ, confidence 0,888518 và ngày 07/12/2026 trong gói Overture kiểm checksum. Xã Mao Điền 10930. HEZA 04/2026 trang 4 dòng 45 đối chiếu tên và ngành sản xuất. URL năm 2024 hết thời gian chờ, chưa tái lập được diện tích 18.907,2 m². Dùng ĐTM năm 2023 bảng 2 trang 38–40, phép chiếu EPSG:9209 suy định. Điểm cách biên CN2.9 phía trong 33,62 m, diện tích 19.161,255 m² lệch +1,35% so với 18.907 m². Chỉ nhận ở mức điểm tham chiếu nhà máy, chưa xác minh cổng hoặc hoạt động.
- Staging data/staging/sites1043/ giữ tài liệu và hàng chờ riêng. Không nhận các điểm bị giữ lại ở 0/README.md, 1/outlet-review.json, osm-audit.json, Changhong, May Hải Anh hoặc hồ sơ đăng ký. Không phục vụ PDF, ZIP, workbook hay báo cáo nội bộ. Dựng bằng scripts/data/parcels1043.py với ba đường dẫn đầu vào theo thứ tự rồi node scripts/data/sites1043.mjs trên staging đã đối chiếu. Không đổi SDK, motion hoặc logic đường.

### Kiểm thử

| Lệnh | Exit | Kết quả |
|---|---:|---|
| npm test | 0 | 33/33. Kiểm 128 điểm cũ, bảy liên kết, nguồn và nhãn, 404/retry tệp CDLA, không hiển thị tập thiếu |
| npm run check:data | 0 | Kiểm cả bản mới và các bản rollback, đối chiếu năm lớp còn lại với bản cha |
| npm run build | 0 | Chọn đúng hp-sites-20261218-1043, gzip ước tính 284.336 byte ban đầu, trừ đường, tài liệu và SDK |
| node tests/release-http.mjs | 0 | [HTTP](../data/staging/sites1043/http.json), tải đủ hai phần cơ sở, chặn staging, không tải đường ban đầu, chỉ 10525-roads-0.geojson sau khi chọn |
| npm run test:browser | 1 | [Chrome sandbox](../data/staging/atlas-qa/run-20261218035511461/report.json) kiểm SHA và chặn tài nguyên riêng trước khi timeout Runtime.enable. Chưa xác nhận UI 1440×900, 390×844, 360×800 hay giảm chuyển động trên bản mới |

Không hạ sandbox. WeMap live chưa kiểm, không đổi token.

## 18/12/2026 · lượt 11:36 · giai đoạn 6 · chờ Quân duyệt

CEVIN-LAPTOP, D:/Code/Market Research, PowerShell. Thư mục không có .git. Đã so SHA bản đang phục vụ và bản 10:43 trước khi ghi. Bản nội bộ [hp-sites-20261218-1136](../data/processed/sites1136/manifest.json) đã build vào [dist](../dist/data/manifest.json). SHA-256 hai manifest cùng bằng e7f1aa9c6d0af7a4cc5cac7d76b8c8364170ac93f45436682ae47c7410ec86eb. Kiểm lại 154/154 tệp dữ liệu theo manifest. Không triển khai.

| Lớp | Trước | Sau | Phủ và giới hạn |
|---|---:|---:|---|
| Thành phố | 1 | 1 | Giữ nguyên hình học và sai khác topology đã ghi |
| Xã/phường/đặc khu | 114 | 114 | Giữ mã 2025 |
| Dân số | 114 | 114 | Giữ mốc gốc |
| Đường/ngõ | 101.454 | 101.454 | 114 đơn vị, theo bản trích OSM, tải theo vùng |
| POI | 2.799 | 2.799 | 113 đơn vị có điểm |
| Cơ sở | 139 | 144 | 44 → 48 đơn vị có mẫu, 66 chưa có mẫu |

[Đối chiếu 114 đơn vị](../data/staging/sites1136/coverage-114.csv) · [QA và khoảng cách](../data/staging/sites1136/qa.json) · [Kiểm thửa và lý do giữ lại](../data/staging/sites1136/spatial.json). Thêm Tân An 11167 (Đức Minh), Thủy Nguyên 11560 (Vincom Royal Island), Gia Phúc 11050 (V52), Đồ Sơn 11455 (Huazhong). Dương Kinh 11692 đã có mẫu, nay thêm kho CFS Maersk tại HTM.

- Giữ nguyên hai tập 135 + 4, nối thành 139 + 5. Từng điểm mới có tọa độ WGS84 nằm trong thành phố và đúng một đa giác cấp xã, không trùng ID hoặc tên chuẩn hóa với cơ sở, gần nhất cách 855,55 m. Đối chiếu POI theo ID, tên và bán kính 50 m. Đức Minh và Vincom khớp đúng ID, tọa độ và mã. Tổng sau trừ 9 liên kết đã biết là 2.934 (+3). Không suy ra số pháp nhân hay hoạt động hiện tại.
- Bốn điểm OSM từ proposal-crosschecked-sites.geojson SHA-256 96bad01f5e73a0de7d0e1ea12f34495c6c85d174d926da35ee6e844f908f98ed. © OpenStreetMap contributors, ODbL 1.0, 16/12/2026. So tọa độ với POI hoặc danh sách đã sàng lọc, đối chiếu Sở Y tế, Vincom, hồ sơ Gia Phúc và Bộ Công Thương qua URL từng điểm. V52 chỉ một tổ hợp, không nhập phía đối diện, hai xưởng chưa rõ tên hay cửa hàng thiếu căn cứ. Mini mart là POI riêng.
- Meta / Overture Places 2026-12-16.0, CDLA-Permissive-2.0, atlas-huazhong-doson-campus-review.geojson SHA-256 e79f40dcef2ba002600b63bfcd929828494db068e0fc2b6745649bcf8a606ef4. Tách sites-cdla.geojson, review_only. HEZA ghi Fu Ming thuê một phần. Tính lại từ bốn đỉnh Bảng 1.5 theo bản rà, EPSG:9210, 69.103,48 m² so với 69.103,5 m², cách mép 60,78 m. Đại diện khu đất, không xác nhận từng xưởng. Đã đối chiếu trích đoạn hồ sơ HEZA và V52 qua chỉ mục khi mở thẳng PDF lỗi. Không tải lại toàn bộ nguồn OSM/Overture hay kiểm thực địa.

| Lệnh | Exit | Kết quả |
|---|---:|---|
| data/staging/geofabrik/py311/bin/python.exe -B scripts/data/gap1136.py | 0 | Hình học, thửa, nguồn cục bộ |
| node scripts/data/sites1136.mjs | 0 | Tạo một lần, giữ riêng bản cha |
| npm run check:data | 0 | [Mọi mốc](../data/staging/sites1136/check-data.log) |
| npm test | 0 | [35/35 đạt](../data/staging/sites1136/test.log) |
| npm run build | 0 | [6 lớp](../data/staging/sites1136/build.log), 286.795 byte gzip ước tính ngoài SDK, đường, tài liệu |
| node tests/release-http.mjs | 0 | [HTTP nội bộ](../data/staging/sites1136/http.json), đủ 144 và 2.799, đường ban đầu 0, chỉ 10525-roads-0.geojson khi chọn, đường dẫn staging thử đều 404 |
| npm run test:browser | Chưa chạy | Quân kiểm Chrome độc lập trên bản này, không chuyển kết quả phiên cũ |

Rollback dữ liệu bằng `npm run build -- --sites1043`. Bản cha vẫn có SHA-256 cc3f016046ac5cef0edd7e128a64a1e3aa9b583ae2a1856d5b3baaf53c100075. CSV gốc giữ 3591400bc30bfe98bcaece790f860fd62074f561caa23ee25edb77fa4d60707a. Không đổi renderer, motion, đường, .qa.

### WeMap · rà tĩnh và phép thử đề xuất, chưa chạy live

[Map](https://docs.wemap.asia/web-sdk/api-reference/map) cho phép Object hoặc string. Trong [gói 0.0.4](https://registry.npmjs.org/wemap-gl-js/0.0.4), setStyle chuyển chuỗi qua loadURL, object qua loadJSON. Nhánh xử lý URL chung sau transformRequest vẫn có thể đổi truy vấn sang /?pb. REST 200 và SDK 403 là kết quả lượt trước. Không kết luận nguyên nhân 403.

1. Trong trang thử độc lập có SDK cục bộ, chặn toàn bộ mạng, dùng [style nền](https://docs.wemap.asia/web-sdk/guides/map-styles/set-a-style) sau. Kiểm style.load, getLayer('bg'), màu nền và không phát sinh yêu cầu tài nguyên. Chỉ kiểm khả năng nhận object.

```js
const map = new wemapgl.Map({
  container: 'map',
  style: {version: 8, sources: {}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': '#123456'}}
  ]}
})
```

2. Chỉ khi có quyền dịch vụ, thử object JSON nguyên vẹn do [Vector Styles](https://docs.wemap.asia/api-docs/maps/v2/vector-styles) chính thức trả về. Kiểm riêng sources.url/TileJSON, tiles, glyphs có {fontstack}/{range}, sprite .json và .png kể cả @2x khi cần. Giữ nguyên cơ chế xác thực chính thức. Không sao chép thông tin xác thực sang URL tài nguyên, không ghi URL truy vấn hay header. Nếu bị từ chối, dừng và chỉ ghi loại tài nguyên cùng mã HTTP.
3. Đạt live khi có tile thật, chữ và biểu tượng cần thiết, các lớp Atlas hiển thị và chọn được địa bàn. Chưa xác nhận quyền tài nguyên hoặc render live. Giữ bản xem trước GeoJSON. Dừng giai đoạn 6.

## 18/12/2026 · lượt 13:57 · hoàn thiện bản chạy cục bộ sau duyệt giai đoạn 6

CEVIN-LAPTOP, D:/Code/Market Research, PowerShell, Node 24.11.1. Không có thư mục Git. Trước khi ghi, manifest bản chạy và bản dữ liệu 11:36 đều khớp E7F1AA9C6D0AF7A4CC5CAC7D76B8C8364170AC93F45436682AE47C7410EC86EB. ZIP Atlas-WeMap-Local-Phase6-Rebased-v4.zip khớp B7C3ED3871CDAC1ABFDC436C4C6BDAE07E230F419E495801225D13F981AF03E3. Đối chiếu bảy tệp gốc, bảy nội dung trong ZIP và thư mục patched, cùng patch-report.json; tất cả khớp. Áp đúng bảy tệp, không cần rebase mã ứng dụng.

- src/app.js, src/wemap.js, src/views.js, src/atlas.css, src/domain.js.
- tests/wemap.test.mjs và tests/local-sdk-sources.test.mjs.
- Điều chỉnh riêng tests/explorer.mjs vì selector nút Cách bật cũ đã thay. Kịch bản kiểm Bật SDK cục bộ khi CDN bị chặn, bản xem trước và nút thử lại còn hiển thị, nguồn ghi đúng 9 giao nhau. Không thay mã nguồn bản vá sau áp dụng.
- README.md ghi demo hai phút, rollback và điều kiện bật live. Bản sao sáu tệp đã có, kịch bản Chrome cũ và tài liệu trước chỉnh sửa nằm tại [baseline](../data/staging/wemap-local-1357/baseline/). [Hash trước/sau](../data/staging/wemap-local-1357/patch-report.json). Tệp test mới có baseline null; rollback thì chuyển tệp này vào staging riêng nếu còn đúng hash, giữ lại mọi thay đổi phát sinh.

Mặc định mở bản xem trước GeoJSON. Nút Bật SDK cục bộ tải WeMap GL JS 0.0.4 từ CDN với SRI SHA-384 và style object nền trơn, không gọi dịch vụ bản đồ nền. Adapter nhận sáu source dữ liệu, giữ nhóm điểm, màu dân số, lựa chọn địa bàn, thời lượng camera 240 ms hoặc 0 khi giảm chuyển động. Chế độ local không tạo ScaleControl để nhường Chú giải, không yêu cầu glyph/sprite từ xa. Có nhãn "WeMap SDK · dữ liệu cục bộ", "Không có bản đồ nền WeMap", nút Dùng xem trước và đường quay lại GeoJSON khi khởi tạo lỗi hoặc mất WebGL. Các điểm cụm ở SDK local chưa có chữ và số glyph. Chưa xác nhận kết quả render thực tế trong Chrome của lần này.

### Kiểm dữ liệu và bản chạy

| Lớp | Số lượng | Ghi chú |
|---|---:|---|
| Địa giới thành phố | 1 | nguyên |
| Xã/phường/đặc khu | 114 | nguyên |
| Dân số | 114 | nguyên |
| Đường/ngõ | 101.454 | nguyên, lazy shard |
| POI | 2.799 | 113 đơn vị có điểm |
| Cơ sở doanh nghiệp | 144 | mẫu ở 48 đơn vị |

9 liên kết giữa POI và cơ sở, tổng gộp sau trừ liên kết đã biết 2.934. Không suy ra số pháp nhân. [Kiểm toàn vẹn cuối](../data/staging/wemap-local-1357/integrity-final.json) khớp 154/154 tệp SHA ở bản dữ liệu lẫn dist, giấy phép CDLA và manifest. Bản rollback 10:43 vẫn có SHA CC3F016046AC5CEF0EDD7E128A64A1E3AA9B583AE2A1856D5B3BAAF53C100075. CSV gốc vẫn SHA 3591400BC30BFE98BCAECE790F860FD62074F561CAA23EE25EDB77FA4D60707A. Không đổi pipeline, staging dữ liệu riêng, quyền nguồn, phương thức tải đường, hay .qa.

| Lệnh | Exit | Kết quả |
|---|---:|---|
| npm run check:data | 0 | [Log](../data/staging/wemap-local-1357/check-data.log) · mọi bản dữ liệu đều qua kiểm |
| npm test | 0 | [Log](../data/staging/wemap-local-1357/test.log) · 40/40 đạt, gồm mode local 6 source, lỗi tải SDK, WebGL lost, click/cụm trên adapter giả lập, camera và đếm liên kết |
| npm run build | 0 | [Log](../data/staging/wemap-local-1357/build.log) · đúng bản 11:36, 287.477 byte gzip ước tính ngoài SDK/đường/tài liệu |
| node tests/release-http.mjs | 0 | [Log](../data/staging/wemap-local-1357/release-http.log) · 144 cơ sở, 2.799 POI, không gọi đường ban đầu, chỉ 10525-roads-0.geojson khi chọn, staging 404 |
| npm run test:browser | 1 | [Log](../data/staging/wemap-local-1357/browser.log), [Chrome sandbox lần đầu](../data/staging/atlas-qa/run-20261218070123523/report.json) · 1440/390/360 đều timeout Runtime.enable trước khi điều hướng, dù kiểm HTTP/hash/chặn dữ liệu riêng đã đạt |
| node data/staging/wemap-local-1357/chrome-tcp.mjs (Chrome) | 1 (mã tiến trình node) | [CDP TCP sandbox](../data/staging/wemap-local-1357/chrome-tcp-1797577370729/report.json) · kết nối CDP được, renderer Runtime.enable timeout |
| node data/staging/wemap-local-1357/chrome-tcp.mjs (Edge) | 1 (mã tiến trình node) | [Edge sandbox](../data/staging/wemap-local-1357/chrome-tcp-1797577399222/report.json) · lỗi tương tự |

Không vô hiệu hóa sandbox. Chưa có ảnh mới, chưa xác nhận trực quan 1440×900, 390×844, 360×800, chọn thật phường/POI trên canvas SDK, reduced motion hay fallback CDN trong trình duyệt. Các test adapter và HTTP đã chạy, nhưng không thay cho QA browser.

### WeMap live

Nhận thông tin do Quân cung cấp ở lượt 13:57: trình duyệt gọi trực tiếp style/PBF/PNG trả 403 thiếu CORS; Node lấy style và vector tile trả 200. Không suy ra lý do quyền truy cập từ đó. Không thực hiện lại yêu cầu tài nguyên live. Cần nhà cung cấp cấu hình truy cập browser cho origin cục bộ với style/TileJSON/tile/glyph/sprite, và kiểm chứng tile thật cùng các lớp Atlas trước khi xác nhận live. Không proxy, không đổi origin để vượt giới hạn dịch vụ, không phát hành dữ liệu nội bộ.

### Dev server và nghiệm thu

Sau build, không phát hiện listener 4173; khởi động riêng Node scripts/serve.mjs bằng đường dẫn tuyệt đối với cwd dự án, chạy nền ẩn, PID 41260. Không dừng tiến trình khác. [HTTP dev](../data/staging/wemap-local-1357/dev-http.json) trả 200 ở 127.0.0.1:4173, SHA từng file HTTP khớp dist. Đây là địa chỉ trên chính CEVIN-LAPTOP. Hướng dẫn demo và rollback trong README.md. Chờ Quân kiểm Chrome độc lập trước khi nghiệm thu bản SDK cục bộ. Không deploy.

Chạy lại kịch bản Chrome đã chỉnh cuối qua đúng entry point đang phục vụ, PORT=4173, sandbox bật. Exit 1, [report](../data/staging/atlas-qa/run-20261218070450090/report.json), [log](../data/staging/wemap-local-1357/browser-entry.log). Các hash HTTP và đường dẫn riêng bị chặn đều đạt; cả ba viewport vẫn timeout Runtime.enable trước khi mở trang.

## 18/12 · Thử kết nối WeMap bằng API key trên trình duyệt

Thêm hộp thoại Kết nối WeMap và 2 lựa chọn chủ động trong src/app.js, views.js, atlas.css, wemap.js. SDK 0.0.4 dùng accessToken và tự chọn osm-bright như style cũ. REST gọi trực tiếp Vector Styles bằng key rồi chuyển object vào Map, giữ nguyên địa chỉ tài nguyên con. Không proxy. Lỗi hoặc hủy trả về GeoJSON. Giữ SDK cục bộ. Bản sao trước chỉnh sửa ở data/staging/wemap-browser-key-1510/.
npm test 44/44 (gồm kiểm thử giả lập REST, 403, CORS và hủy trong tests/wemap.test.mjs), npm run check:data, npm run build và node tests/release-http.mjs đều exit 0. Trên 4173 trang chủ, JS thay đổi, CSS và manifest đều HTTP 200 khớp dist. Chưa thử khóa thật, chưa xác nhận Chrome hoặc tile live. Mốc dữ liệu hp-sites-20261218-1136 giữ nguyên.

## 18/12 · Kiểm Chrome và chế độ tự động

Chrome sandbox với hồ sơ tạm mới kết nối được CDP nhưng GPU process thoát -1073741790 (access denied), Chrome dừng trước khi mở Atlas. Thử tắt GPU và dùng SwiftShader riêng vẫn bị chặn. Không nhập khóa thật hay gọi API có xác thực. Chưa xác nhận nền live.
Bổ sung tùy chọn Tự động trong Kết nối WeMap. Trình duyệt thử REST trước, khi fetch gặp lỗi vận chuyển TypeError thì thử SDK mặc định một lần. Dừng nếu đọc được 401/403. CORS có thể che mã HTTP. Phân biệt lỗi CDN, WebGL, style và tile khi SDK cung cấp đủ tín hiệu. npm test 46/46, npm run build, node tests/release-http.mjs đều exit 0. Trang, app.js, views.js, wemap.js và manifest ở cổng 4173 trả 200 khớp dist. Log và mã trước sửa ở data/staging/wemap-diagnosis-1527/.
18/12 · Tự kết nối qua cấu hình .env của server local. Lựa chọn thủ công được ưu tiên nếu cấu hình trả chậm. npm test 46/46, build và release-http exit 0. Trang 4173 HTTP 200, cấu hình cùng origin khớp và no-store, mở trực tiếp config 403, .env 404, dist không chứa khóa. Chưa kiểm lại trong Chrome sau khi bật tự kết nối. Chỉ sử dụng khóa dành cho trình duyệt.
18/12 · Sửa thao tác kéo WeMap trong src/wemap.js, bỏ stop khi dragstart, bật dragPan và cảm ứng. src/app.js, views.js, atlas.css chuyển nút đổi nền vào Lớp dữ liệu, ẩn thông báo khi đã kết nối. tests/wemap.test.mjs thêm kiểm tra hồi quy. npm test 48/48, build và release-http exit 0. HTTP 4173 khớp dist. Bản sao và log trong data/staging/atlas-pan-ux. QA Chrome bị chặn trong quá trình kiểm tra do phát sinh kết nối telemetry ngoài phạm vi. Chưa xác nhận thao tác kéo trên thiết bị thật.
18/12 · Sửa trang trống ở cổng 4173. createPreview gọi insets khi đo canvas trước khi sdkReady khởi tạo. tests/initial-layout.test.mjs tái hiện ReferenceError trước sửa, đạt sau khi đổi thứ tự trong src/app.js. npm test 49/49 và npm run build exit 0. HTTP app.js 200 khớp bản sửa trên server terminal đang chạy. Chưa kiểm trực quan Chrome.

## 18/12 · 15:52 · Khử chồng nét Atlas

CEVIN-LAPTOP, D:/Code/Market Research. Giữ dữ liệu hp-sites-20261218-1136 E7F1AA9C6D0AF7A4CC5CAC7D76B8C8364170AC93F45436682AE47C7410EC86EB. Đối chiếu 156 tệp nguồn và bản phục vụ, CSV 3591400BC30BFE98BCAECE790F860FD62074F561CAA23EE25EDB77FA4D60707A, rollback 1043 CC3F016046AC5CEF0EDD7E128A64A1E3AA9B583AE2A1856D5B3BAAF53C100075. Không thay dữ liệu/snap/clip hình học. Audit endpoint 6 chữ số thập phân: 4.885 đoạn duy nhất, 2.791 đoạn có hai chủ sở hữu, 2.094 đoạn rìa, 0 chồng đoạn thẳng không cùng endpoint. Theo audit Quân cung cấp: city ngoài union 52,983603 km²; union ngoài city 44,609182 km²; không chồng diện tích giữa ward. Ranh chỉ tham khảo.

Helper administrativeStrokes dùng chung Canvas (kể cả inset Bạch Long Vĩ) và WeMap SDK local/provider/REST. Cache theo collection; nối đoạn đúng endpoint không phân nhánh, giữ nguyên polygon chọn/fill/hit/labels. Chỉ Thành phố: viền gốc; chỉ xã/phường: tất cả nét cấp xã mỗi đoạn một lần, kể đảo/lỗ; cả hai: viền thành phố và nét chia sẻ; cả hai tắt: không stroke hành chính nền Atlas, dân số/viền vùng đang chọn vẫn độc lập. Nếu city tải chậm, giữ toàn bộ nét cấp xã đến khi city có dữ liệu. Loại outline ngầm của fill SDK. Không ẩn lớp hành chính của nền WeMap vì chưa xác nhận ID/phân loại style thật. Không thay cơ chế kéo/zoom, lazy roads. Không crossfade nét hành chính cũ lên tổ hợp mới; giữ motion khác.

npm test 54/54 exit 0 (lần thử thêm kéo có lỗi teardown mock cancelAnimationFrame; đã sửa và chạy lại), npm run check:data 0, npm run build 0, node tests/release-http.mjs 0. Test Canvas/adapter mô phỏng đạt bốn tổ hợp, đảo/lỗ, delayed data, switch, hit, zoom/drag. HTTP 4173 200, hash khớp dist, PID 31424 ban đầu không dừng. [Backup/log/hash](../data/staging/boundaries-1552/). Chrome không chạy lại do kiểm trước bị chặn telemetry ngoài phạm vi; chưa xác nhận trực quan SDK live trên tile thật. 
Rollback UI: đối chiếu before.json và verification.json, sao chép tệp từ backup về đúng vị trí, chuyển tests/boundaries.test.mjs vào staging nếu cần (không xóa), rồi test/build. Không rollback UI chồng lên bản 15:59 nếu chưa đối chiếu.

## 18/12 · 15:59 · WeMap tự động, không chọn nền

Giữ nguyên src/domain.js, src/preview.js, src/wemap.js của 15:52 (SHA khớp). Không đọc, in, sửa .env/khóa thật; không đổi serve, endpoint, SDK, thứ tự kết nối auto REST rồi SDK khi lỗi vận chuyển, hoặc cơ chế bảo mật. Bỏ toàn bộ nút/handler/DOM nhập key, picker nền, chọn phương thức, lựa chọn SDK cục bộ/GeoJSON trong app; SDK adapter nội bộ vẫn được kiểm thử. Trạng thái dạng dòng ngay dưới header, không overlay bản đồ, biến mất khi SDK báo ready. Khi thiếu cấu hình/403/CDN/WebGL/style/tile lỗi, tự fallback GeoJSON có nhãn. Tự kết nối kể cả khi đang mở Nguồn dữ liệu; hủy callback cũ khi pagehide và tự kết nối lại nếu bfcache pageshow. Giữ dialog nguồn và sáu switch, attribution, ranh mới, tìm kiếm, kéo/zoom/lazy road.

npm test 55/55 exit 0 (tests/auto-start.test.mjs chạy entry point với fetch/DOM/SDK giả lập: tự cấu hình, mount SDK, REST style giả, 403/thiếu cấu hình/503, nguồn mở lúc tải, không selector cũ, sáu switch, không eager road; kiểm thử SDK giả lập và Canvas bốn tổ hợp vẫn đạt). npm run check:data exit 0; npm run build exit 0 (289767 bytes estimate gzip ban đầu); node tests/release-http.mjs exit 0 (chỉ shard 10525, staging bị 404); node --check tests/explorer.mjs exit 0. Browser script cập nhật tự động kết nối bằng fixture nội bộ bị chặn CDN, không dùng credential thật. Không chạy Chrome sandbox lại vì kiểm trước bị từ chối telemetry ngoài phạm vi; chưa xác nhận render 1440/390 bằng trình duyệt thật, kéo live hay tile thật trong lượt này. 
HTTP 127.0.0.1:4173 trả 200 cho index, app, CSS, adapter, preview, helper, views và manifest, SHA khớp dist; kiểm HTML dòng trạng thái ngoài viewport, không còn selector điều khiển nền. Giữ tất cả 156 release files, CSV và rollback 1043, 114 đơn vị, 101454 đường, 2799 POI, 144 điểm cơ sở/48 đơn vị, 9 liên kết. [Backup trước 15:59, log và SHA](../data/staging/wemap-auto-ui-1559/). README cập nhật demo không cần chọn nền. PID server của Quân vẫn giữ nguyên. Rollback riêng 15:59: phục hồi các tệp đã sao trong backup sau đối chiếu SHA, chuyển tests/auto-start.test.mjs khỏi glob test vào staging nếu cần, build lại; giữ helper ranh 15:52. Không push/deploy.

## 18/12 · Sửa lớp Đường, ngõ và ngách chỉ hiện một mẩu

Nguyên nhân: scripts/build.mjs chỉ dùng release đầy đủ khi có data/processed/local/manifest.json, thư mục này bị gitignore. Trên checkout sạch (máy mới, Vercel) build lùi về pilot: roads.geojson 1.123 đoạn trong 4 bbox mẫu. Sửa: điều kiện dùng release dựa vào manifest của chính release được chọn (sites1136 nếu không có expand17). Thứ hai, core.autocrlf=true đổi CDLA-Permissive-2.0.txt sang CRLF, làm check1136 lệch SHA giấy phép. Thêm `*.txt text eol=lf` vào .gitattributes và checkout lại 3 tệp giấy phép. Không đổi dữ liệu, schema hay code UI.

npm run build exit 0: dist dùng hp-sites-20261218-1136, 101.454 đoạn đường/114 đơn vị, 147 shard roads (lần đếm đầu ghi 148 vì lẫn roads.geojson pilot sót trong dist). npm test: 56 test, 48 đạt, 3 lỗi, 5 bỏ qua (số đính chính theo QA). 3 test lỗi giống hệt trước khi sửa (coverage1011, sites1136, verified) vì thiếu data/staging/ và data/processed/local/, đều bị gitignore. Chưa kiểm trực quan Chrome/WeMap live. Lưu ý: manifest release ghi distribution internal_only, Quân cần quyết trước khi để Vercel phát hành công khai. Không push/deploy.
18/12 · Sau khi build lại, trang 4173 báo lỗi đường/POI/cơ sở. Nguyên nhân: server đang chạy (PID 7704) lập danh sách tệp được phép từ manifest pilot lúc khởi động, nên trả 404 cho shard đường, sites-cdla.geojson, overture.geojson. scripts/serve.mjs giờ đọc lại danh sách khi mtime của dist/data/manifest.json đổi. Đã kiểm: server cổng 4999 chạy với bản pilot trả 404 cho 10525-roads-0, build đầy đủ xong trả 200 (sites-cdla 200) mà không khởi động lại. node tests/explorer.mjs (Chrome cục bộ, không WeMap live) đạt toàn bộ, không exception. npm test 47 đạt / 3 lỗi có từ trước. Server 4173 cần khởi động lại một lần để dùng mã mới.
18/12 · Làm nổi điểm tiện ích/cơ sở đang chọn trên bản đồ. src/app.js truyền `picked` (loại + feature của s.point) xuống renderer. src/preview.js vẽ điểm đang chọn trên cùng (đè lên cụm): vòng nền trắng mờ, viền trắng + teal, chấm/ô vuông lớn hơn viền trắng; canvas.dataset.point ghi id để kiểm. src/wemap.js thêm nguồn `picked` với 3 lớp picked-halo/picked-ring/picked ở trên cùng, ẩn khi bỏ chọn hoặc tắt lớp; lỗi lớp highlight không báo lỗi lớp dữ liệu. Không đổi dữ liệu/schema. tests/wemap.test.mjs thêm test (24/24 đạt), tests/explorer.mjs chờ dataset.point sau khi chọn cơ sở. npm test 48 đạt / 3 lỗi có từ trước (thiếu data/staging). node tests/explorer.mjs 30 mục đạt, 0 exception, ảnh hong-phat-1440/390 trong data/staging/atlas-qa/run-20261218132615582. WeMap live chưa thử (chỉ adapter giả lập).
18/12 · Lớp Đường, ngõ và ngách theo DESIGN-SYSTEM/map-interactions. Trước: mọi đường nét ~1px, không dày theo zoom, vùng chọn tô đè lên đường. Sau: 3 bậc theo `highway`/`is_alley` (roadTier trong src/preview.js): chính motorway→tertiary #425B76, nhánh #74879B, ngõ/ngách/lối đi #8A9BB0 (chỉ hiện khi đủ zoom). Độ rộng theo mét thật (14/7/3,5 m, có kẹp min/max), viền trắng khi đủ rộng, nét tròn; tô vùng chọn vẽ dưới đường, viền vùng vẫn ở trên. src/wemap.js cùng 3 bậc: alley z15+, side-case/side z13–15+, main-case/main z9+, width interpolate exponential 2, line-cap round. Chú giải thêm "Ngõ, ngách, lối đi" (src/views.js, src/atlas.css). Không đổi dữ liệu/schema; đường vẫn tải theo xã. Ảnh trước/sau (Canvas, Chrome 1440): scratchpad/roads/before-*.png, v2-*.png, pop-*.png. npm test 48 đạt / 3 lỗi cũ; wemap.test 24/24. WeMap live chưa thử.
18/12 · QA độc lập bằng 3 sub agent (UI/UX, chức năng, đáp ứng đề bài), chỉ đọc. Đã sửa ngay: giới hạn độ rộng đường (chính 11px, nhánh 6px, ngõ 3,5px; WeMap tương ứng) để đường đôi không dính thành dải tối; danh sách đường Việt hóa loại đường (giữ thẻ OSM để truy vết); build xóa dist/data trước khi chép (hết roads.geojson pilot sót lại); Home đưa Danh mục về trang đầu; đính chính số shard/test ở trên. npm test 56: 48 đạt / 3 lỗi cũ / 5 bỏ qua; explorer 30 mục, 0 exception.
Còn mở, cần Quân quyết: (1) Vercel tĩnh không có /config.json nên không bao giờ chạy WeMap SDK; WeMap live chưa từng được kiểm. (2) manifest internal_only và AGENTS.md cấm public, nhưng repo có vercel.json; HEAD chưa có các sửa build. (3) Đường chỉ xem theo từng xã, chưa có tổng quan toàn tỉnh (cần thêm tệp/manifest đường chính, đổi hợp đồng dữ liệu). (4) Doanh nghiệp 144 điểm/48 xã, chưa xác minh thực địa. (5) Chưa có nhãn tên đường trên bản đồ; nguồn dữ liệu hiện mã nội bộ; ghi công Overture/Địa Chỉ Việt chưa ở chân bản đồ; check:data chỉ kiểm pilot trên checkout sạch.

## 18/12 · Làm 5 việc còn mở sau QA

1. WeMap khi không có khóa: src/app.js dùng createMap mode 'local' (WeMap GL JS, style nền trơn, không token) thay cho Canvas; chỉ khi SDK không khởi động mới về Canvas và nêu lý do cấu hình. Thông báo "WeMap SDK · Nền trơn · Chưa cấu hình khóa WeMap". scripts/build.mjs ghi dist/config.json từ biến môi trường WEMAP_PUBLIC_TOKEN lúc build (không đọc .env, xóa tệp cũ mỗi lần build); vercel.json thêm buildCommand và header no-store cho /config.json. tests/auto-start.test.mjs cập nhật: thiếu khóa → map local, sources hp-wards; lỗi cấu hình + SDK không hỗ trợ → GeoJSON. Chưa kiểm WeMap thật (không khóa, CDN bị chặn trong test).
2. Phát hành: không tự đổi internal_only, không deploy/push. Các sửa build đã sẵn sàng để commit lên nhánh chờ Quân duyệt.
3. Đường chính toàn thành phố: scripts/data/roads-overview.mjs → data/processed/roads-overview/ (6.677 đoạn, 114 đơn vị, manifest riêng gắn SHA manifest cha). domain.loadRoadOverview kiểm profile/revision/sha256/số đoạn; app tải khi bật lớp Đường; Canvas và WeMap (nguồn roadsMain, overview-case/overview) vẽ dưới mạng đường chi tiết của xã; nhạt hơn ở zoom toàn thành phố. serve.mjs cho phép 2 tệp mới. wemap.test thêm test thứ tự/ẩn hiện.
4. Doanh nghiệp: Overpass (bbox Hải Phòng, office=company, man_made=works, industrial, tên "Công ty"; 1 ô phía đông bị 502) cho 244 đối tượng, 104 có tên chưa có trong bản phát hành, lẫn trạm biến áp/kho và vài điểm ngoài tỉnh. Không phát hành vì chưa xác minh; cần nguồn tốt hơn (HEZA + geocode, Overture places) và quyết định của Quân. Dữ liệu tạm ở scratchpad, không vào repo.
5. Nhãn tên đường dọc tuyến trên Canvas khi zoom đường phố (gộp đoạn gần thẳng, tránh đè nhãn xã/điểm, tối đa 60) và lớp symbol road-names/overview-names trên WeMap (chỉ khi có style WeMap có glyph). Hộp Nguồn hiện tên nguồn tiếng Việt (mã nội bộ ở tooltip). Chân bản đồ thêm Overture và Địa Chỉ Việt CC BY 4.0 (gọn trên mobile). npm run check:data trên checkout sạch kiểm sites1136 và tổng quan đường thay vì chỉ pilot.
Kiểm: npm run check:data exit 0; npm test 57: 49 đạt / 3 lỗi cũ (thiếu data/staging, data/processed/local) / 5 bỏ qua; node tests/explorer.mjs 30 mục, 0 exception; ảnh scratchpad/roads/city-*.png, v6-*.png. README và docs/data/data-pipeline.md cập nhật.

## 18/12 · Kiểm từng xã (114/114) và sửa viền thành phố

Sub agent kiểm chỉ đọc, kết quả trong scratchpad/qa-wards (wards-audit.csv, issues.csv, contact-1..5.png). Đạt: hình học 114 xã hợp lệ, không chồng lấn; administrativeStrokes 4.885 cạnh (2.791 chung, 2.094 biên), không thiếu/thừa/lặp, chiều dài nét = chu vi; đường 103.602 đoạn khớp manifest ở 114/114 xã, 100% đỉnh trong polygon xã; trình duyệt chọn đủ 114 xã, 0 exception. Không đạt: viền thành phố từ province.geojson lệch hợp hình xã (xã ngoài viền 44,74 km², thành phố ngoài xã 53,13 km²; lệch tới 1,38 km ở Đồ Sơn, Đông Hải; 91 đảo Cát Hải ngoài viền), ranh xã lẫn với đường.
Sửa mã (không đổi dữ liệu): src/domain.js administrativeStrokes dựng viền thành phố từ cạnh biên ngoài của các xã khi đã có wards; province.geojson chỉ là dự phòng khi wards chưa tải. src/preview.js tô nền thành phố theo polygon xã; vẽ ranh sau lớp đường, có viền trắng khi bật lớp Đường. src/wemap.js đưa 3 lớp ranh lên trên lớp đường. tests/boundaries.test.mjs và tests/wemap.test.mjs cập nhật hợp đồng (viền = biên ngoài xã; dự phòng province). npm test 57: 49 đạt / 3 lỗi cũ / 5 bỏ qua; explorer 30 mục, 0 exception; ảnh scratchpad/roads/fix-*.png.
Còn lại về dữ liệu (cần duyệt): tạo province.geojson bằng dissolve 114 xã trong pipeline; area_km2 (diện tích hành chính) lệch hình học ở Cát Hải −31%, Đông Hải −23%, Đồ Sơn −14%, Hải An −11%; polygon Bạch Long Vĩ thô; 111/114 vòng ngược chiều RFC 7946 (chưa ảnh hưởng hiển thị).

## 18/12 · Bộ chọn bản đồ nền WeMap

Nguồn kiểu nền: docs.wemap.asia/web-sdk/guides chỉ nêu `wemap://osm-bright/style.json`; danh sách đầy đủ lấy từ bộ chọn style có sẵn trong SDK đang dùng (unpkg wemap-gl-js@0.0.4/dist/wemap-gl.js, lớp WeStyleSelector, tiêu đề "Chế độ xem bản đồ"): osm-bright, carto, mapbox-bright, tomtom, tomtom-night, osm-liberty tại `https://apis.wemap.asia/v2/styles/<id>/style.json`. Không có kiểu vệ tinh/hybrid trong SDK hay tài liệu nên không đưa vào (không đoán tên). Gọi thử không khóa trả 401 cho mọi tên, không phân biệt được tên có thật.
src/wemap.js: `basemaps`, `setBasemap(id)`, `basemap()`, tùy chọn `basemap`/`onBasemap`. Tải style qua REST với khóa, kiểm 200 + version 8 + nguồn vector/raster, bỏ center/zoom/bearing/pitch của style, `setStyle(style,{diff:false})`; render chờ `style.load` rồi xóa cache, thêm lại mọi nguồn/lớp hp-* đúng thứ tự, ảnh hp-square, điểm đang chọn, font của style mới. Lỗi tải (404/không hợp lệ/mạng) hoặc 401/403 giữ nền cũ; lỗi khi style mới đang nạp hoặc lỗi ô của nền người dùng chọn → quay về style trước, không dừng map; nếu chính style cũ lỗi mới về GeoJSON như trước. Lựa chọn nhớ được tải ngay lúc khởi động, không có thì về osm-bright. Listener `style.load` gỡ khi destroy.
src/app.js lưu mã kiểu nền ở localStorage `atlas-hp-basemap`. src/views.js + atlas.css: nhóm radio gốc "Bản đồ nền WeMap" (6 lựa chọn, lưới 3 cột, 2 cột ≤360px, dấu ✓ + viền cho mục chọn, vòng focus) trong panel Lớp dữ liệu (sidebar desktop, sheet mobile). Nền trơn/không khóa/GeoJSON: hiện nhưng vô hiệu, không mục nào được chọn, kèm lý do bằng chữ.
Kiểm: node --test tests/wemap.test.mjs 29/29 (4 test mới: thứ tự hp-* và camera sau đổi nền, 404/403/lỗi khi nạp giữ nền cũ, nền nhớ lỗi về mặc định, local không đổi được và destroy gỡ listener). npm test 61: 53 đạt / 3 lỗi cũ (thiếu data/staging, data/processed/local) / 5 bỏ qua. npm run build exit 0. node tests/explorer.mjs: toàn bộ PASS, 0 exception, mục mới "base style picker disabled with reason in GeoJSON fallback, no overflow" ở 360/390/1440; ảnh data/staging/atlas-qa/run-20261218140746053/basemap-*.png.
Chưa kiểm: WeMap live (không có khóa trong lượt này, CDN bị chặn trong test Chrome), nên chưa biết khóa của nhóm được phép dùng kiểu nào trong 6 kiểu, chưa thấy render thật của nền Ban đêm, chưa kiểm attribution sau khi đổi style trên SDK thật.

## 18/12 · Rà từng xã, bổ sung tiện ích và doanh nghiệp từ OSM Overpass (hp-osm-20261218-1218)

Bản phát hành mới data/processed/osm1218/ (cha sites1136, manifest 9b6e078a…f70e899, distribution internal_only). scripts/data/osm1218.mjs fetch|build|--check: 123 truy vấn Overpass theo bbox từng xã (overpass-api.de quá tải 502 gần như suốt phiên nên phần lớn trả về từ mirror maps.mail.ru; private.coffee lỗi DB), User-Agent chung, nghỉ ≥ 6 s, 2 luồng, thô + SHA ở data/staging/osm1218/ (gitignore). Gán xã bằng PIP tự viết, kiểm chéo bằng intersects của check.mjs; 201 điểm ngoài 114 xã và 2 điểm ngoài bounds bị bỏ, không có điểm tâm xã.
Kết quả thật: POI 2.799 → 3.679 (+880; OSM 2.622 → 3.502, Overture 177 giữ nguyên), 113/114 đơn vị có POI (Bạch Long Vĩ vẫn 0), 78 đơn vị tăng. Doanh nghiệp 144 → 438 điểm cơ sở (+294), 48 → 62 đơn vị; 179 điểm mới là chi nhánh/cửa hàng thương hiệu trùng đối tượng POI (related_poi_id), tổng hai lớp sau khử liên kết 3.929. Loại 196 trạm biến áp/công trình điện/công trình công cộng, 62 văn phòng nhà nước/hội/bảo vệ, 32 tên chung chung ("Nhà xưởng", "xí nghiệp"), 12 điểm dừng xe buýt mang tên công ty, 4 vùng trồng vải gắn nhầm landuse=industrial; POI shop=electronics thực chất là TBA/LBS/cầu dao bị loại. Bảng rà 114 xã: data/processed/osm1218/coverage-114.csv (9 nhóm lớn trước/sau, doanh nghiệp trước/sau, ghi chú).
Sửa kèm: scripts/data/local.mjs check1218 (và nhánh --check); scripts/build.mjs ưu tiên osm1218 > expand17 > sites1136, cờ --sites1136/--expand17 để lùi, bỏ qua tổng quan đường nếu manifest cha không khớp thay vì dừng build; roads-overview.mjs releaseDir thêm osm1218 và đã chạy lại (6.677 đoạn, cha = manifest mới); src/domain.js thêm nhãn nhóm POI/loại cơ sở mới; src/views.js thêm nhãn nguồn OSM_OVERPASS_1218; tests/osm1218.test.mjs; tests/release-http.mjs nhận revision mới.
Kiểm: node scripts/data/osm1218.mjs --check exit 0 (dựng lại từ staging khớp từng byte, 127 tệp thô); node --test tests/osm1218.test.mjs 4/4; npm test 66: 58 đạt / 3 lỗi cũ (thiếu data/staging/sites1136, data/processed/local, coverage1011 staging) / 5 bỏ qua; npm run check:data exit 0; npm run build exit 0 (dist hp-osm-20261218-1218); node tests/release-http.mjs pass (121 nhóm POI, chỉ shard 10525, staging 404). Chưa kiểm trực quan trình duyệt/WeMap live với bản này.
Giới hạn: OSM là dữ liệu cộng đồng, chưa xác minh thực địa hay tình trạng hoạt động; điểm doanh nghiệp không phải danh bạ pháp nhân, gồm cả KCN/CCN (loại "Khu, cụm công nghiệp") và chi nhánh ngân hàng/cây xăng. Độ phủ rất không đều: 60 đơn vị dưới 10 POI (chủ yếu xã thuộc Hải Dương cũ và Tiên Lãng/Vĩnh Bảo), 52 đơn vị chưa có điểm doanh nghiệp; không suy ra mật độ thương mại từ các xã này. Tọa độ way/relation mới là tâm bbox Overpass (osm_polygon_center), có thể lệch khỏi khuôn viên. Tên cửa hàng nhỏ có thể là tên người theo cách đặt tên phổ biến; không giữ trường liên hệ.

## 2026-12-18 · Gộp osm1218 + bộ chọn nền WeMap, QA độc lập, sửa trước khi push
- Sửa adapter: sau khi bản đồ chạy, lỗi ô nền (vd. lớp địa hình klokantech 404 của Liberty) không còn tắt WeMap hay đổi nền về cũ.
- Sửa QA S1: chỉ nhớ kiểu nền sau khi người đọc đổi và SDK vẽ xong; nếu WeMap khởi động lỗi với kiểu nền đã nhớ khác mặc định thì xóa lựa chọn đã nhớ.
- Sửa QA S2: khi đang đổi nền, các radio không bị `disabled` (dùng `aria-disabled`) nên focus bàn phím không rơi về `<body>`.
- QA S3: ghi chú nghĩa cột `coverage-114.csv` trong docs/data/data-pipeline.md (không sửa bản phát hành đã khóa sha).
- Lệnh: `npm run build` exit 0 (hp-osm-20261218-1218); `npm run check:data` exit 0; `npm test` 66 test, 58 đạt, 3 lỗi có từ trước (thiếu data/staging, data/processed/local), 5 bỏ qua; `node tests/explorer.mjs` 31/31 PASS (một lần chạy trước đó có lỗi chập chờn nút "thử lại", hai lần chạy lại đều đạt); QA độc lập: 38/38 test, 880 POI + 294 doanh nghiệp mới đều nằm đúng xã.
- Giới hạn: **WeMap live chưa kiểm trên trình duyệt** (Cloudflare trả 403 cho Chrome headless); từ Node với khóa, cả 6 kiểu nền tải được style/sprite/font/ô vector. Phân loại OSM còn vài điểm đáng xem lại (KCN tính là doanh nghiệp, cặp trùng ~200 m, 390/880 POI mới không tên).
- Bước sau: Quân duyệt nhánh `khanh_branch`; quyết định `internal_only` khi repo đang public.

## 18/12/2026 · hp-ward-20261218-18

Máy CEVIN-LAPTOP, D:/Code/Market Research. Mã từ main d563265, HEAD Git thư mục chính vẫn ở 16b3ae7 do hạn chế ghi Git. Bản cha hp-osm-20261218-1218, SHA256 9b6e078a8f19170d0722f1aa3e6cdd30b139756f22b5d9bbf168cd9b1f70e899. Bản mới data/processed/ward18 và dist/data/manifest.json cùng SHA256 ad8f37e3d9b70aa407b2d25cdbfc1952c113738f5ce8ffa999e14892089c1fdb. Nội bộ, không thay đổi .env, không push hoặc deploy.

- POI 3.679 → 5.053, tăng tại 87 đơn vị, phủ 113 → 114. Có 300 trong 1.374 điểm bổ sung chỉ có nhãn loại. Cơ sở 438 → 871, tăng tại 77 đơn vị, phủ 62 → 88. Còn 26 đơn vị chưa có mẫu. Không xác nhận tình trạng mở cửa, số doanh nghiệp đăng ký hay pháp nhân.
- Có 198 liên kết mới trong 433 cơ sở bổ sung. Sửa thêm một liên kết Hồng Phát cùng OSM way/743224594, không thay tọa độ. Tổng cũ công bố 3.929, sau hiệu chỉnh 3.928. Tổng mới 5.537 sau trừ 387 liên kết đã biết, tăng 1.609 so với mốc hiệu chỉnh. Có thêm địa điểm ở 88 địa bàn. Bốn lớp địa giới thành phố, 114 ranh xã, 114 bản ghi dân số và 101.454 đường giữ nguyên. Tổng quan 6.677 đoạn đường chính giữ nguyên hình học.
- [Đối chiếu 114 địa bàn](../data/staging/ward18/doi-chieu-114.csv), [bảng kiểm](../data/staging/ward18/coverage-114.csv), [SHA và lô](../data/staging/ward18/audit.json), [giữ lại](../data/staging/ward18/held.json), [kiểm định không gian](../data/staging/ward18/independent/candidate-audit.json). Phép rà tự động theo mã, tên, phân loại, khoảng cách, điểm trong đa giác và quyền ghi trên nguồn. Không phải khảo sát hiện trường.
- Nguồn Geofabrik Việt Nam 16/12/2026, ODbL 1.0 và Overture 2026-12-16.0 Meta/Microsoft CDLA-Permissive-2.0 từ các tệp có sẵn. Quét lại OSM PBF, đối chiếu các lô expand17 và lọc 8.933 ứng viên Overture. Overpass cho đảo trả 502. PBF có hai vùng leisure=park way/1450015974 và way/1450015975 nằm trọn trong 11948. Bến tàu node/7533901788 ngoài ranh nên không nhập. 77 bản ghi ngoài đường bao thành phố nhưng trong đúng một xã. 195 cặp gần cần lưu ý, cặp mới Vincom và điểm dừng xe buýt cùng tên là hai loại riêng.
- Quy trình nội bộ từ thư mục gốc dùng data/staging/ward18/screen.py, public.py (Python kèm osmium và Shapely), links.py, node scripts/data/ward18.mjs --assemble (chỉ tạo lần đầu), independent/audit.py. Bản thử lỗi trước sửa liên kết giữ ở first-audit. Rollback dữ liệu bằng npm run build -- --osm1218, trở lại bằng npm run build. Có bản sao trước sửa trong data/staging/ward18/backup.
- Kiểm tra Shapely sau sửa exit 0. npm run check:data exit 0. npm test đầu tiên 69/70 exit 1 do CSV trên Git có SHA c9f663a6… thay cho 3591400b… trên máy cũ. Hai commit Git có cùng byte CSV. Test cập nhật khóa cả hai SHA và kiểm 6 chênh lệch của CSV Git so với dân số theo cặp diện tích và quy mô. Kiến Thụy, Lê Thanh Nghị (trống dân số), Hà Đông, Cẩm Giang, Đại Sơn và Hải Hưng cần đối chiếu thêm. Không sửa CSV hoặc lớp dân số.
- npm test cuối 70/70 exit 0, npm run build exit 0, node tests/release-http.mjs exit 0 trên cổng tạm, 130 nhóm, chọn Hải Dương chỉ tải 10525-roads-0.geojson, staging trả 404. Kiểm thêm SHA 154 tệp dist và số hiển thị trong Nguồn đạt. Chưa chạy Chrome hoặc WeMap live ở lượt này. Không thay đổi tiến trình cổng 4173.

## 19/12/2026 · hp-gap-20261219 · cơ sở tại địa bàn thiếu mẫu

CEVIN-LAPTOP, D:/Code/Market Research. Ba agent đối chiếu độc lập theo địa bàn. Bản cha ward18 SHA256 ad8f37e3d9b70aa407b2d25cdbfc1952c113738f5ce8ffa999e14892089c1fdb. Manifest data/processed/gap19 và dist/data SHA256 079e60e2053fcbd4799c2f1cf16b05053445cb736873e633d5e4a65bee9c8a1f. Khôi phục npm run build -- --ward18. Bản sao ở data/staging/gap19/backup. Không thay .env, Git, cấu hình live hoặc triển khai.

- Cơ sở từ 871 lên 897, độ phủ từ 88 lên 112/114. Chỉ thêm ở 24 địa bàn thiếu mẫu. 12 liên kết POI cũ, 14 vị trí mới. 399 giao nhau, tổng sau trừ liên kết 5.551. POI 5.053, ranh thành phố, 114 xã, dân số và 101.454 đường giữ nguyên. 
- [Đối chiếu 26 địa bàn](../data/staging/gap19/doi-chieu-26.csv) · [114 đơn vị](../data/staging/gap19/coverage-114.csv) · [nguồn bổ sung](../data/staging/gap19/matches.txt) · [kiểm hình học](../data/staging/gap19/independent/candidate-audit.json). Nguồn tên và địa bàn gồm trang đơn vị, phụ lục 42/2026, Sở Y tế, danh mục thương mại và dịch vụ. Danh mục có thể sử dụng cùng nguồn. Riêng Thanh Tâm Coffee chỉ dẫn về trang tra cứu chung để tránh đưa mã cá nhân vào ứng dụng.
- Chạy lại trích xuất offline từ 14 nhóm Parquet đã lưu bằng data/staging/expand17/cdla/finish.py với --include-low-confidence. Trong 61.192 dòng thuộc một xã có 59.630 ứng viên trước rà địa bàn. Tuyển theo danh sách đối chiếu bằng data/staging/gap19/select_sites.py và node scripts/data/gap19.mjs --assemble. Toàn bộ tọa độ từ Overture Places 2026-12-16.0 Meta CDLA-Permissive-2.0, ngưỡng 0,70 kèm rà từng tên và khu vực. Không gán tâm, không xác nhận hoạt động, vị trí cổng hay pháp nhân. Chỉ lưu dạng cần rà soát.
- Giữ ngoài Chợ Cầu ở Vĩnh Thuận do lệch khoảng 390 m, các điểm khác thiếu đối chiếu đủ cụ thể. Bạch Long Vĩ có tên địa danh và 502 Cafe độ tin cậy thấp. Loại các đề xuất mâu thuẫn như UMC, Cầu Đầm, Houjicha, Hapitex, Khiên Hà, không đếm lại alias. held.json chỉ ghi loại trong bước ghép sau tuyển.
- Kiểm Shapely exit 0, 0 lỗi và không thêm cặp nghi trùng theo ngưỡng. 77 bản ghi ngoài ranh thành phố từ bản trước. npm run check:data, npm test 71/71, npm run build đều exit 0. node tests/release-http.mjs lượt đầu exit 1 do EACCES ở 127.0.0.1:48724, chạy lại cổng thử khác exit 0. Chỉ tải tệp đường 10525 khi chọn, staging bị chặn. Kiểm SHA 154 tệp dist và số liệu hiển thị Nguồn đạt. Chưa chạy Chrome hoặc WeMap live.

### 2026-12-19 — Thanh công cụ
Gỡ bộ chọn nền, giữ WeMap và 6 lớp. node --test tests/auto-start.test.mjs tests/wemap.test.mjs tests/initial-layout.test.mjs đạt 32/32. node --check tests/explorer.mjs đạt. Chưa chạy WeMap live, cần đối chiếu giao diện trên trình duyệt.
Đã đồng bộ dist/views.js từ src/views.js sau khi phát hiện bản phục vụ cũ. node --check dist/views.js đạt, so khớp nội dung và kiểm tra không còn bộ chọn. HTTP localhost:4173 bị chặn EACCES, chưa kiểm tra trực quan.

## 19/12/2026 · hp-deep-20261219 · bổ sung theo địa bàn

CEVIN-LAPTOP, D:/Code/Market Research. Bản cha hp-gap-20261219 SHA 079e60e2053fcbd4799c2f1cf16b05053445cb736873e633d5e4a65bee9c8a1f. Manifest data/processed/deep19 và dist/data cùng SHA c379b5e03fc153d672029eeae09e2b94936662cb40aca56c7669add583c1f186. Nội bộ. Không đổi .env, push hay deploy. Rollback npm run build -- --gap19. Bản sao trước sửa tại data/staging/deep19/backup.

- [Tổng hợp 114 địa bàn](../data/staging/deep19/tong-hop-114.csv) · [POI theo địa bàn](../data/staging/deep19/tien-ich-theo-xa.csv) · [Danh sách cơ sở bổ sung](../data/staging/deep19/co-so-bo-sung.csv). Cột trống cơ sở là thiếu mẫu.
- Rà các nhóm 64 và 50 địa bàn, ưu tiên 55 nơi có 1–2 điểm và hai nơi chưa có. POI 5.053 → 6.207, tăng ở 108 địa bàn. Sáu nơi chưa có POI bổ sung đạt gồm Lê Đại Hành, Thái Tân, Yết Kiêu, Hải Hưng, Kiến Hưng và Bạch Long Vĩ. Cơ sở 897 → 1.030, tăng tại 41 địa bàn có 1–2 mẫu và Vĩnh Thuận. Còn 21 địa bàn có 1–2 điểm và Bạch Long Vĩ chưa có mẫu. 116 liên kết mới gồm 54 POI cũ và 62 POI đợt này. 17 vị trí cơ sở riêng. Sau trừ 515 liên kết đã biết, tổng gộp 5.551 → 6.722. Giữ 114 ranh xã, địa giới, dân số và 101.454 đường.
- Tọa độ từ bản trích Overture Meta/Microsoft 2026-12-16.0 có sẵn, CDLA-Permissive-2.0, 59.630 ứng viên trước lọc. Tệp west.json và east.json của agent, refs.txt ghi nguồn bổ sung, curate.py lọc, scripts/data/deep19.mjs --assemble ghép một lần. 19 cơ sở có URL đối chiếu bổ sung, còn lại theo tên và loại dịch vụ, chỉ cần rà soát. Không xác nhận hoạt động, vị trí cổng hoặc số pháp nhân.
- Vĩnh Thuận có Nhạc Cụ Cao Cường, Phương Uyên Nail Beauty Spa, Minh Anh Spa and Beauty và Cửa hàng nội thất cao cấp Khánh Hòa. Cao Cường khớp nguồn cửa hàng trên đường 10. Bạch Long Vĩ chưa có tọa độ dùng được cho bưu cục, 502 Cafe chưa có đối chiếu và điểm tin cậy thấp. Agent bị automatic approval review chặn khi theo dõi quét PBF do telemetry ngoài phạm vi, chưa xác nhận kết quả lần quét thêm.
- independent/audit.py Shapely exit 0, không có cặp nghi trùng mới theo ngưỡng. 81 bản ghi ngoài ranh thành phố, tăng 4, đều thuộc đúng một xã. npm run check:data, npm test 72/72, npm run build, node tests/release-http.mjs đều exit 0. Kiểm SHA 154 tệp dist, số liệu hiển thị Nguồn và HTTP cổng thử riêng đạt. Chỉ tải đường chi tiết 10525 khi chọn, staging 404. Không kiểm lại Chrome hoặc WeMap live.

## 19/12/2026 · Tìm địa điểm và chỉ đường

- Atlas tìm theo tên, địa chỉ và khu vực, giữ riêng từng chi nhánh. WeMap Search v2 bổ sung sau 400 ms từ 3 ký tự. Chọn A/B, ghim và đảo chiều. Routing v2 dùng ô tô, chỉ vẽ hình học trả về. Giữ sáu lớp và WeMap GL JS.
- node scripts/build.mjs, node --test tests/*.test.mjs (74/74), node tests/release-http.mjs và node tests/explorer.mjs đạt. HTTP 4173 khớp manifest hp-target-20261219. Ca Bạch Long Vĩ lấy số tiện ích theo manifest (5 thay vì 0).
- Node gọi thật Search và Routing. Ga Hải Phòng đến Bảo tàng Hải Phòng 66 Điện Biên Phủ đạt 1,01 km và 2 phút, đảo chiều 1,23 km và 2 phút. Chrome 1440/390 dùng SDK thật với nền và địa chỉ mô phỏng, phát lại hình học, thử ghim, đảo chiều và lỗi 503. Bộ explorer 1440/390/360 kiểm tra GeoJSON và sáu lớp.
- Chrome headless trực tiếp gặp Cloudflare 403. Truy vấn 18 Hoàng Diệu ngoài Atlas chưa xác nhận qua API. Cần kiểm tra lại địa chỉ và tuyến trên Chrome có quyền truy cập WeMap. Không có tuyến giả khi mất mạng.

## 19/12/2026 · hp-review-20261219 và kiểm thử Chrome có cửa sổ

- PBF 16/12/2026 khớp SHA. data/staging/poi_review19/extract.py, audit.py, review.json đối chiếu 17 trường hợp. Thêm node/6474418794 là lối vào Động Trung Trang, khác bảng địa chất. 14 đã có và hai phà ngoài ranh. Giữ tên trường An Lão chờ chứng cứ cơ sở. 6.219 POI, 1.041 doanh nghiệp, 518 liên kết, 6.742 điểm. node scripts/data/poi-review19.mjs tạo bản nội bộ. Check dữ liệu, build và HTTP đạt.
- Chrome desktop có cửa sổ ở 1920 × 945 và 1366 × 768. 647 và 550 khung, không ló GeoJSON. Skeleton dùng chung, giảm chuyển động tĩnh. Lỗi SDK, cấu hình và ô nền được mô phỏng. Thử lại và chọn dự phòng thủ công đạt. Tab, Escape, sáu lớp, Hồng Phát, ga, tìm A/B, đảo chiều, ghim, đóng, kéo và zoom đạt. Tìm 18 Hoàng Diệu và gọi tuyến thật đã thành công sau timeout. 390 px cần chờ bảng chi tiết trượt xong trước khi chạm. Ảnh .qa/Atlas-Desktop.html.
- node --test tests/*.test.mjs 74/74, node tests/explorer.mjs, node tests/release-http.mjs, node tests/launch-live.mjs đạt. launch-live cần Chrome và http://127.0.0.1:4173 có khóa. Không có kiểm thử điện thoại vật lý.

## 19/12/2026 · Tách chỉ đường, gộp tìm kiếm Atlas và WeMap (khanh_branch)

- Chỉ đường có nút và bảng riêng (src/trip.js), không dùng ô tìm kiếm đầu trang. Điểm đi và điểm đến có ô nhập, xóa, ghim riêng. Đủ hai điểm thì tự tìm tuyến, có thời gian, quãng đường, các bước đi, đảo chiều và thử lại. Mở địa điểm khác rồi đóng sẽ quay lại tuyến. Đóng bảng thì ẩn tuyến, giữ hai điểm.
- Tìm kiếm dùng chung src/searchbox.js. Atlas khớp nhiều từ không cần liền nhau, theo loại, địa chỉ, xã và một số viết tắt (bv, đh, ks). Bỏ tìm theo tọa độ. Gộp điểm trùng tên trong 80 m, giữ chi nhánh ở xa.
- WeMap: geocode-1/autocomplete (v1, tài liệu WeMap xếp loại legacy) là nguồn chính, giới hạn khung Hải Phòng, chờ 300 ms từ 3 ký tự. v2/geocode-2/search dự phòng khi v1 lỗi hoặc rỗng. Đo ngày 19/12: v2 thường mất 3 đến 10 giây hoặc trả 503, v1 phần lớn 0,2 đến 2,6 giây. Tên xã của kết quả lấy từ ranh Atlas do nhãn WeMap còn theo địa giới cũ.
- Chọn kết quả WeMap mở thẻ địa điểm có ghi nguồn, trước đây mở thẳng chỉ đường. Không lưu kết quả WeMap.
- Khóa của nhóm chỉ mở profile car. motorbike, motorcycle, foot và bike đều trả 400, nên chưa có chọn xe máy.
- Kiểm tra: npm test 72 đạt, 5 bỏ qua, 4 lỗi có từ trước do máy này thiếu data/staging và data/processed/local. node tests/explorer.mjs và node tests/release-http.mjs exit 0. WeMap thật trong trình duyệt tại 1280, 820 và 360 px: tìm, chọn, đảo chiều, ghim, lỗi 503 mô phỏng, thử lại. Chưa thử điện thoại thật.
- Rà soát lại cùng ngày: sửa lỗi tuyến đang tìm bị dừng hẳn khi mở bảng khác rồi bấm Xóa tìm kiếm hoặc Toàn cảnh. Bản đồ giữ đúng tuyến hoặc địa điểm WeMap khi kết nối lại và khi chuyển sang bản dự phòng. Thử thêm kết quả về muộn, tên chứa mã HTML, đóng mở lại tuyến. npm test, explorer và release-http cho kết quả như trên.

## 19/12/2026 · hp-full-20261219, dữ liệu mở cho đủ 114 đơn vị (khanh_branch)

- Tiện ích 6.219 → 26.139, cơ sở 1.041 → 3.974, địa điểm hợp nhất 6.742 → 29.595. Một bộ tiêu chí cho mọi đơn vị. Bản cha poi_review19. Manifest data/processed/full19 SHA-256 48bf1a650fcae7f72ed927e555c73fa629749f12c454c97a8146cdbb12e175c2.
- Quy trình: scripts/data/full19-screen.mjs sàng 61.192 điểm Overture trong ranh (độ tin cậy từ 0,60), tám subagent đọc 25.152 điểm theo vùng, node scripts/data/full19.mjs --assemble ghép. Dữ liệu thô, quyết định từng dòng, audit.json và coverage-114.csv ở data/staging/full19 (không đưa vào git).
- OpenStreetMap tải lại toàn thành phố chỉ thêm 2 cơ sở, các bản trước đã lấy gần hết.
- Giao diện: dòng danh sách luôn hiện nhóm, thêm nhóm Karaoke và Sân bay, tìm kiếm hiểu loại địa điểm kèm khu vực (quán ăn lê chân).
- Kiểm tra: npm test 75 đạt, 5 bỏ qua, 4 lỗi có từ trước do máy này thiếu data/staging và data/processed/local. npm run check:data, node tests/explorer.mjs, node tests/release-http.mjs exit 0. Xem trên WeMap thật ở 1.211 px. Dữ liệu tải đầu nén khoảng 2,7 MB, trước 0,6 MB. Máy chủ cục bộ không nén.
- Giới hạn: chưa xác minh thực địa, chưa thử trên điện thoại thật. Độ phủ theo nhóm không đều. Bạch Long Vĩ giữ 5 tiện ích, chưa có cơ sở.
- Rollback: npm run build -- --review19.

## 20/12/2026 · hp-fill-20261219, bổ sung loại thiết yếu còn thiếu (khanh_branch)

- Rà 11 loại thiết yếu × 114 đơn vị bằng data/staging/full19/gaps.mjs: 384 ô trống, còn 221 sau bổ sung. Tiện ích 26.139 → 34.445, cơ sở 3.974 → 5.231, hợp nhất 29.595 → 39.158.
- Nguồn mới AllThePlaces (CC0 1.0). checkJoined và domain.js chấp nhận CC0-1.0 trong tệp rà soát bên cạnh CDLA, riêng từ bản fill19. Giao diện ghi đúng nguồn và giấy phép của từng điểm. Số điện thoại trong nguồn không được ghi lại.
- Quy trình: scripts/data/fill19-screen.mjs, data/staging/fill19/atp.mjs, bốn subagent đọc 10.371 dòng, node scripts/data/fill19.mjs --assemble. Manifest data/processed/fill19 SHA-256 e1511737869139266bc05d72239853edec6c6daee213f5b6b214533e91909c8a.
- Kiểm tra: npm test 77 đạt, 5 bỏ qua, 4 lỗi có từ trước do máy này thiếu data/staging và data/processed/local. npm run check:data, node tests/explorer.mjs, node tests/release-http.mjs exit 0. Dữ liệu tải đầu nén khoảng 3,6 MB.
- Giới hạn: chưa xác minh thực địa, chưa thử điện thoại thật. Bạch Long Vĩ có 7 tiện ích, chưa có cơ sở. Các ô còn trống cần nguồn chính thức có tọa độ hoặc khảo sát.
- Rollback: npm run build -- --full19.

## 20/12/2026 · Sửa lỗi sau kiểm thử hộp trắng và hộp đen, hp-clean-20261220 (khanh_branch)

- Tải lớp lớn: domain.js download() chỉ ngắt khi mạng đứng 20 giây, không ngắt theo tổng thời gian. serve.mjs nén gzip. Lớp tiện ích ở 10 Mbps: trước bị ngắt ở giây 12, nay khoảng 2 giây.
- Bản đồ: SDK WeMap giữ lề của fitBounds rồi cộng vào lần canh điểm sau, nên thêm retainPadding:false. Khung toàn thành phố không tính bảng đang mở.
- Tìm kiếm: chọn kết quả không xóa bộ lọc, Về danh sách giữ trang, khu vực và vị trí cuộn. Nút X chỉ xóa chữ khi danh sách đang mở. Công tắc lớp phản hồi ngay khi đang tải.
- Dữ liệu: scripts/data/clean20.mjs, danh sách từng sửa đổi nằm trong manifest sources.CLEAN20, checkClean20 đối chiếu từng dòng với bản trước. Manifest data/processed/clean20 SHA-256 e439019266869972cfa29220d3c152f3eacc509696ac2ec0fe4b558b7a215e5e.
- npm run check:data nay kiểm cả full19, fill19 và clean20. Trước đây lệnh này bỏ sót hai bản full19 và fill19.
- Kiểm tra: npm test 80 đạt, 5 bỏ qua, 4 lỗi có từ trước do máy này thiếu data/staging và data/processed/local. check:data, explorer, release-http exit 0. Chạy lại các bước gây lỗi trên WeMap thật ở 390x844, 768x1024 và cỡ máy tính: đều đúng.
- Chưa sửa: lỗi nhẹ ở màn hình ngang, chữ lặp và tiếng Anh trong chỉ đường, hướng dẫn người mới, thứ tự nhóm tiện ích. Chưa thử điện thoại thật.
- Rollback dữ liệu: npm run build -- --fill19.

## 20/12/2026 · Sửa nhóm lỗi nhẹ sau kiểm thử (khanh_branch)

- Chỉ đường: navigation.js stepText() bỏ chữ lặp "đường Đường", dịch câu đi phà, ghi "Ô tô và phà". Khoảng cách 995 m trở lên ghi 1 km, dưới 10 m ghi 10 m.
- Màn hình ngang và máy tính bảng nhỏ: ô đang gõ luôn thấy, cụm nút phóng to không còn bị bảng che, đầu tuyến không nằm dưới cụm nút trên bản đồ rộng.
- Bộ lọc tiện ích: domain.js themes chia nhóm thành 13 chủ đề, xếp theo tiếng Việt, kèm số điểm toàn thành phố.
- Hướng dẫn nhanh cho người mới, hiện đến khi bấm Đã hiểu (localStorage atlas-hp-guide), mở lại trong Lớp dữ liệu.
- Khác: chú giải có đường chính khi chưa chọn xã, nút thử tải lại đường chính, lớp Dân số nhạt dần khi phóng gần, bỏ gạch chân giả ở bảng nguồn, vùng chạm liên kết nguồn lớn hơn, đóng Chỉ đường trên điện thoại không nhảy vào ô tìm kiếm, tìm emoji không gọi WeMap.
- Kiểm tra: tests/minor.test.mjs thêm 6 bài. npm test 86 đạt, 5 bỏ qua, 4 lỗi có từ trước do thiếu file cục bộ. check:data, explorer, release-http exit 0. Xem trên WeMap thật ở 740x360 và 390x844.
- Chưa làm: gộp các nhóm tiện ích gần nghĩa, gợi ý khi gõ sai nhiều chỗ, số nhà không có trong WeMap, nút Quay lại của trình duyệt, điện thoại thật.
