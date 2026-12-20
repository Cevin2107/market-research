# Market Research Hải Phòng · Atlas MVP cục bộ

## hp-clean-20261220 · bản nội bộ hiện hành

Sửa lỗi dữ liệu của hp-fill-20261219 tìm được khi kiểm thử, không thêm địa điểm. Có 34.427 tiện ích và 5.229 cơ sở kinh doanh, 518 liên kết, 39.138 địa điểm sau khi trừ giao đã biết.

Bỏ 20 điểm: 19 điểm có địa chỉ ghi ở nơi khác xa tọa độ và 1 điểm trùng OSM. Không đoán tọa độ thay thế. Sửa loại của 69 điểm theo đúng tên (thú y, mầm non, đình đền, quầy thuốc). Sửa 26 địa chỉ hỏng, bỏ 1 số điện thoại trong tên, ghi giấy phép cho 34 cơ sở còn trống.

Trước khi công khai phải xử lý 12 cơ sở chỉ dùng nội bộ (internal_reference_only) và 9 cơ sở theo GEM Wiki, CC BY-NC-SA, không dùng thương mại. Mẫu 240 dòng trước khi sửa có khoảng 3% sai loại, nên bản này vẫn còn sai sót. Chưa xác minh thực địa.

Dùng npm run build -- --fill19 để khôi phục bản trước. Dùng npm run build để chọn clean20.

### Lịch sử

## hp-fill-20261219 · nội bộ

Bổ sung cho hp-full-20261219 sau khi rà 11 loại thiết yếu ở 114 đơn vị. Có 34.445 tiện ích và 5.231 cơ sở kinh doanh, 518 liên kết, 39.158 địa điểm sau khi trừ giao đã biết. Trung vị mỗi đơn vị là 87 tiện ích và 13 cơ sở. Số ô trống (đơn vị chưa có điểm nào của một loại) giảm từ 384 xuống 221 trên 1.254. Bưu điện có ở 114/114 đơn vị.

Nguồn thêm: AllThePlaces bản 05/12/2026 (CC0 1.0), danh sách điểm do VNPost, Techcombank, WinMart, Circle K, Trung Nguyên và Pizza Hut công bố, 597 điểm. Overture Places 2026-12-16.0 (CDLA-Permissive-2.0) có độ tin cậy nguồn 0,50 đến 0,60, hoặc 0,20 đến 0,60 với trường học, y tế, hiệu thuốc, ngân hàng, chợ, ủy ban, nơi thờ tự có tên ghi rõ, 8.966 điểm. Bốn subagent (mô hình AI) đọc từng dòng, không phải người rà. Điểm CC0 nằm cùng tệp với điểm CDLA, mỗi điểm ghi giấy phép riêng.

Còn thiếu: ngân hàng hoặc ATM ở 60 đơn vị, cây xăng 43, ủy ban và cơ quan 32, hiệu thuốc 30, chợ và siêu thị 23, y tế 14, mầm non 13. Các nguồn mở đã dùng không có điểm. Không suy ra nơi đó không có dịch vụ. Điểm thêm ở bản này có độ tin cậy nguồn thấp hơn bản trước, chưa xác minh thực địa.

Dùng npm run build -- --full19 để khôi phục bản trước. Dùng npm run build để chọn fill19.

## hp-full-20261219 · nội bộ

Cả 114 xã, phường, đặc khu dùng chung một bộ tiêu chí. Có 26.139 tiện ích (3.821 OSM, 22.318 Overture) và 3.974 cơ sở kinh doanh. 518 liên kết giữa hai lớp cho 29.595 địa điểm sau khi trừ giao đã biết. Trung vị mỗi đơn vị là 68 tiện ích và 10 cơ sở. 114/114 đơn vị có tiện ích, 113/114 có cơ sở. Bạch Long Vĩ có 5 tiện ích và chưa có mẫu cơ sở đủ căn cứ, giữ null.

Nguồn: Overture Places 2026-12-16.0 (CDLA-Permissive-2.0) và OpenStreetMap qua Overpass ngày 19/12/2026 (ODbL 1.0), giữ ở các tệp riêng. Đã sàng 61.192 điểm Overture trong ranh. Chỉ giữ điểm có tên, độ tin cậy nguồn từ 0,60, chưa báo đóng cửa. Loại tên cá nhân, số liên hệ, quảng cáo, hội nhóm, tên địa bàn, dự án nhà ở, cơ sở quân sự và giam giữ, tọa độ dùng chung giả, địa chỉ khác quận huyện và điểm trùng. 25.152 điểm còn lại được tám subagent (mô hình AI) đọc theo vùng, không phải người rà. 213 điểm có giấy phép khác (CC0, Apache-2.0) để ngoài.

Giới hạn: đây là dữ liệu mở, không phải tổng điều tra và chưa xác minh thực địa. Độ phủ theo nhóm không đều, ví dụ chỉ 52 đơn vị có hiệu thuốc, 38 đơn vị có ngân hàng. Không suy ra nơi không có điểm là nơi không có dịch vụ. Nhóm do máy và tám subagent gán theo tên nên còn sai sót.

Dùng npm run build -- --review19 để khôi phục bản trước. Dùng npm run build để chọn full19.

## hp-deep-20261219 · nội bộ

Rà 114 địa bàn, có 6.207 POI và 1.030 cơ sở. 515 liên kết giữa hai lớp cho 6.722 địa điểm sau khi trừ giao đã biết. Bổ sung 1.154 tiện ích ở 108 đơn vị, 133 cơ sở ở 42 đơn vị. Trong số cơ sở bổ sung, 116 điểm liên kết POI, 17 vị trí riêng. Vĩnh Thuận có 4 cơ sở. Bạch Long Vĩ chưa có mẫu cơ sở đủ căn cứ.

Nguồn tọa độ Overture Maps Foundation, Meta và Microsoft, Places 2026-12-16.0, CDLA-Permissive-2.0. Dữ liệu bổ sung nằm trong hai tệp cần rà soát. Đối chiếu tên và khu vực từ trang đơn vị, danh mục dịch vụ, di tích và hồ sơ công khai khi có. 19 cơ sở có liên kết tham chiếu thêm. Các cơ sở còn lại phân loại theo tên và nhóm dịch vụ của nguồn, không xác nhận đăng ký hoặc hoạt động. Kiểm tra mã, vị trí trong ranh xã, trùng ID, tên và khoảng cách. Chưa xác minh thực địa. 81 bản ghi nằm ngoài ranh thành phố nhưng thuộc đúng một đơn vị cấp xã.

Dùng npm run build -- --gap19 để khôi phục bản trước. Dùng npm run build để chọn deep19.

## hp-gap-20261219 · nội bộ

Có 897 điểm cơ sở trên 112/114 đơn vị, tăng 26 điểm tại 24 địa bàn trước đây chưa có mẫu. Vĩnh Thuận và Bạch Long Vĩ còn thiếu mẫu. 12 trong 26 điểm đã có ở lớp POI. Hai lớp có 5.551 địa điểm sau khi trừ 399 liên kết đã biết. 5.053 tiện ích và bốn lớp còn lại giữ nguyên.

Tất cả 26 điểm mới dùng tọa độ Overture Maps Foundation, Meta, Places 2026-12-16.0, CDLA-Permissive-2.0. Giữ riêng trong sites-cdla.geojson ở trạng thái cần rà soát. Tên và khu vực được đối chiếu với trang đơn vị, hồ sơ, danh mục dịch vụ hoặc điểm bán. Nguồn danh mục có thể dùng chung dữ liệu. Mức tin cậy từ 0,70 là chỉ số của nguồn, không phải sai số GPS. Chưa xác minh thực địa, tình trạng hoạt động hoặc số pháp nhân.

Dùng npm run build -- --ward18 để trở lại bản trước. Dùng npm run build -- --gap19 để chọn gap19.


## hp-ward-20261218-18 · lịch sử

Bản nền hp-osm-20261218-1218 có 3.679 tiện ích và 438 cơ sở. Bản này có 5.053 tiện ích ở 114/114 địa bàn và 871 cơ sở ở 88/114 địa bàn. Khi gộp hai lớp, trừ 387 liên kết đã biết còn 5.537 địa điểm. Đã sửa liên kết Hồng Phát cùng OSM way/743224594, giữ tọa độ gốc. Có 26 địa bàn chưa có mẫu cơ sở. Những điểm được ghi nhận trên bản đồ có thể thuộc cùng chuỗi, chưa xác minh pháp nhân hay hoạt động.

- © OpenStreetMap contributors, ODbL 1.0. Trích xuất Geofabrik Việt Nam 16/12/2026 bổ sung 315 POI, 84 cơ sở. Hai vùng leisure=park ở Bạch Long Vĩ chỉ có thẻ loại. Không gán tên, không di chuyển bến tàu ngoài ranh.
- Overture Maps Foundation, Meta và Microsoft, CDLA-Permissive-2.0, bản 2026-12-16.0. Tệp cần rà soát riêng bổ sung 1.059 POI và 349 cơ sở. Đối chiếu tên với loại, tọa độ với đúng một xã, loại trùng theo mã, tên và khoảng cách. Ngưỡng tin cậy nguồn từ 0,85 cho cơ sở, trường, bệnh viện, di tích và chùa, từ 0,90 cho nhóm POI còn lại. Chưa khảo sát thực địa.
- Tổng tăng 1.374 POI gồm 300 điểm chưa có tên. Trong 433 cơ sở thêm có 198 liên kết POI. Có 77 bản ghi ngoài đường bao thành phố nhưng thuộc đúng một địa bàn. Không điều chỉnh ranh.
- CSV trong Git khác bản gốc máy trước đây và có sáu dòng khác lớp dân số về dân số hoặc diện tích. Lớp dân số giữ nguyên dữ liệu của osm1218.

Dùng npm run build -- --osm1218 để trở về dữ liệu của main. Dùng npm run build -- --ward18 để chọn ward18.

### Lịch sử

## hp-sites-20261218-1136 · bản nội bộ trước

144 điểm cơ sở tại 48/114 đơn vị. Thêm Đức Minh, Vincom Royal Island, V52 và kho CFS Maersk từ OSM (© OpenStreetMap contributors, ODbL 1.0). Tệp sites-cdla.geojson riêng có thêm khu nhà xưởng Huazhong từ Meta, Overture Maps Foundation (CDLA-Permissive-2.0). Hồ sơ HEZA ghi nhận Fu Ming thuê một phần khu đất. Chưa xác minh hoạt động hiện tại. Không dùng để đếm pháp nhân.

9 liên kết với 2.799 POI cho 2.934 điểm sau khi trừ các liên kết đã biết. Đơn vị chưa có mẫu không đồng nghĩa không có cơ sở. Năm lớp khác giữ nguyên. Nguồn và SHA trong manifest, URL hồ sơ trên từng điểm. Dùng `npm run build -- --sites1043` để phục hồi dữ liệu 10:43 và `npm run build` để trở về 11:36.

### Lịch sử các bản trước

## hp-sites-20261218-1043 · bản nội bộ

139 cơ sở tại 44 đơn vị, trong đó 128 điểm từ bản 10:11 được giữ nguyên. Thêm ba nhà máy theo hồ sơ lịch sử, bốn điểm giao dịch hoặc bán lẻ OSM, ba cửa hàng cùng hệ thống Điện máy XANH và một nhà máy đối chiếu theo Overture. Trạng thái hiện tại chưa xác nhận. Bảy điểm liên kết POI chỉ tính một lần khi gộp theo ID, tổng 2.931 bản ghi sau khử trùng liên lớp. Đây không phải số pháp nhân.

Dữ liệu OSM theo ODbL 1.0, © OpenStreetMap contributors. Tệp sites-cdla.geojson tách riêng bốn điểm từ Overture Maps Foundation, Microsoft và Meta, CDLA-Permissive-2.0. Tham chiếu địa điểm theo từng điểm. Không phân phối hồ sơ gốc. Điểm Hồng Trí dùng đối chiếu ĐTM 2023, EPSG:9209 suy định, diện tích lệch 1,35%. Các phần sau mô tả những bản trước.

Bản 10:43 ở data/processed/sites1043/. Chọn bằng npm run build -- --sites1043. Để quay lại bản 10:11 dùng npm run build -- --coverage1011 và khởi động lại npm start.

## Bản nội bộ hp-coverage-20261218-1011

Bản 10:11 ở data/processed/coverage1011/. Có 2.799 POI tại 113/114 đơn vị gồm 2.622 điểm © OpenStreetMap contributors theo ODbL 1.0 và 177 ứng viên cần rà soát từ Overture Maps Foundation, Meta và Microsoft theo CDLA-Permissive-2.0. Hai tệp tách riêng, ngày nguồn 16/12/2026. Xem https://www.openstreetmap.org/copyright và https://docs.overturemaps.org/attribution/#places. Toàn văn CDLA-Permissive-2.0.txt có trong bản chạy. Bạch Long Vĩ chưa có điểm đạt tiêu chí. Không suy ra mức cung ứng thực hay xếp hạng địa bàn.

128 điểm cơ sở tại 34 đơn vị bao gồm 30 điểm cũ, 88 điểm mới chỉ ghi nhận trên OSM, 6 điểm OSM có đối chiếu và 4 điểm theo hồ sơ lịch sử. Không xác nhận trạng thái hiện tại. Các bảng và workbook nội bộ không được phục vụ. Các mục dưới là lịch sử bản trước.

Bản 10:11 chọn bằng npm run build -- --coverage1011. Quay về bản 1.502 POI bằng npm run build -- --verified hoặc v2 bằng npm run build -- --v2. Khởi động lại máy chủ sau khi đổi bản.

## Bản nội bộ hp-verified-20261218

Bản trước giữ cấu trúc v2 và sáu lớp. Tổng khi đó là 1.502 POI trong 18 nhóm ở 76 đơn vị và 30 điểm mẫu doanh nghiệp ở 19 đơn vị. Thêm 77 điểm tiện ích OSM và 4 điểm đại diện bên trong đa giác cơ sở công nghiệp OSM. Tình trạng hoạt động chưa xác nhận. Dùng bản trích Geofabrik ngày 16/12/2026, © OpenStreetMap contributors, ODbL 1.0. Bảng chợ, trường, y tế và hồ sơ doanh nghiệp chỉ dùng đối chiếu nội bộ. Không phát hành lại các workbook. Các tổng v2 và pilot phía dưới thuộc các bản trước.

Xem [nhật ký kiểm định](docs/PROGRESS.md). Dùng --verified để chọn data/processed/verified/. Quay về dữ liệu v2 bằng `npm run build -- --v2`, sau đó dùng `npm start`.

Atlas tra cứu Hải Phòng sau sắp xếp năm 2025. WeMap GL JS 0.0.4 là renderer mặc định, tự kết nối bằng cấu hình máy chủ. Khi chưa cấu hình hoặc kết nối thất bại, GeoJSON tự hiển thị dữ liệu với trạng thái ở dưới header. Không cần nhập khóa trong giao diện; có thể đổi bản đồ nền WeMap trong panel Lớp dữ liệu khi đã có khóa. Chỉ sử dụng nội bộ.

## Chạy trên Windows

Dùng Node.js 24.11.1 hoặc bản 24 mới hơn. Từ PowerShell trong thư mục dự án, không cần tải gói từ npm.

```powershell
Set-Location -LiteralPath 'D:\Code\Market Research'
npm run check:data
npm test
npm run dev
```

Mở [http://127.0.0.1:4173](http://127.0.0.1:4173). Dừng bằng Ctrl+C. `npm run dev` kiểm dữ liệu, build một lần rồi phục vụ riêng `dist/` trên loopback. Nếu máy chủ đã chạy, chỉ cần `npm run build` sau chỉnh sửa rồi tải lại trang. `npm start` dùng bản đã build. Đổi cổng bằng `$env:PORT` khi cần. Không mở HTML trực tiếp qua file://.

### Demo trong 2 phút (trên chính CEVIN-LAPTOP)

1. Mở http://127.0.0.1:4173 trong Chrome trên laptop. Nếu máy chủ chưa chạy, dùng `npm run dev` tại thư mục trên. Nếu đang chạy, chỉ tải lại trang sau build.
2. WeMap tự kết nối với cấu hình sẵn. Khi thành công, thanh trạng thái biến mất. Nếu lỗi, Atlas tự hiển thị GeoJSON và bộ chọn "Bản đồ nền WeMap" bị vô hiệu kèm lý do. Tắt một lớp địa giới để xem riêng; bật cả hai chỉ hiển thị viền thành phố và nét chung cấp xã. Các nét thuộc nền WeMap có thể vẫn xuất hiện.
3. Gõ `Hai Duong` rồi Enter để chọn phường 10525. Bật Dân số, đổi sang mật độ. Tắt/bật Xã, phường và đặc khu. Bật Đường, ngõ và ngách để tải đúng vùng đã chọn; mở Chú giải.
4. Bật Điểm tiện ích và Cơ sở doanh nghiệp, chọn điểm hoặc cụm đã hiển thị. Có thể tìm thêm địa điểm qua danh sách và bộ lọc. Mở Nguồn dữ liệu để đối chiếu 144 điểm cơ sở, 2.799 POI và 9 liên kết giữa hai lớp. Tìm `Bach Long Vi` để thấy nhãn chưa khảo sát.
5. Dùng Chrome DevTools Device Toolbar để kiểm ở 390 × 844 và 360 × 800, sau đó thử chế độ giảm chuyển động. Đây vẫn là trang loopback của laptop; không dùng địa chỉ này trên điện thoại để truy cập máy khác.

### Giới hạn WeMap và kiểm thử

Khi có WEMAP_PUBLIC_TOKEN trong .env ở thư mục gốc, Atlas tự kết nối khi mở trang: vẫn dùng WeMap SDK, thử đối tượng style REST trước và SDK mặc định nếu lỗi vận chuyển theo cơ chế hiện tại. Biến môi trường của máy chủ được ưu tiên, giá trị rỗng tắt tự kết nối. Tải lại trang sau khi đổi .env. Chỉ dùng khóa được phép cung cấp cho trình duyệt vì SDK nhận qua /config.json; không chia sẻ .env hoặc log mạng. Nếu không cấu hình, CDN/WebGL hoặc tài nguyên nền gặp lỗi, GeoJSON tự hiển thị, bộ chọn nền bị vô hiệu. 401/403 không tự thử né quyền. SDK báo sẵn sàng chưa chứng minh đã render tile thật; cần kiểm thử trực quan tile và sáu lớp theo [tiêu chí nghiệm thu](docs/product/acceptance-criteria.md). Không dùng proxy hay đổi origin để vượt giới hạn dịch vụ.

Bản đồ nền: panel Lớp dữ liệu có nhóm radio "Bản đồ nền WeMap" gồm Mặc định (osm-bright), Đường phố (mapbox-bright), Liberty (osm-liberty), Carto (carto), TomTom (tomtom), Ban đêm (tomtom-night). Danh sách lấy từ bộ chọn style có sẵn trong chính wemap-gl-js@0.0.4 (WeStyleSelector, `https://apis.wemap.asia/v2/styles/<id>/style.json`); tài liệu công khai docs.wemap.asia chỉ nêu osm-bright và không có kiểu vệ tinh nên Atlas không có "Vệ tinh". Mỗi lần chọn, style được tải qua REST với khóa và kiểm (HTTP 200, version 8, có nguồn vector/raster); lỗi hoặc 401/403 thì giữ nền cũ, đánh dấu "Không khả dụng" và báo bằng chữ. Đổi nền dùng setStyle rồi thêm lại toàn bộ lớp hp-* đúng thứ tự, giữ camera và điểm đang chọn. Lựa chọn lưu ở localStorage khóa `atlas-hp-basemap` (chỉ mã kiểu nền). Chỉ đổi được khi trang dùng style WeMap tải bằng khóa; nền trơn và GeoJSON hiện bộ chọn vô hiệu. Chưa kiểm với WeMap live.

Không có khóa (hoặc không đọc được /config.json): Atlas vẫn vẽ sáu lớp bằng WeMap GL JS trên nền trơn (trạng thái "WeMap SDK · Nền trơn"); chỉ khi chính SDK không khởi động được (CDN/WebGL) mới dùng bản xem trước GeoJSON/Canvas. Hosting tĩnh (Vercel) không có scripts/serve.mjs: `npm run build` ghi `dist/config.json` khi biến môi trường `WEMAP_PUBLIC_TOKEN` có giá trị lúc build (không đọc .env). Chỉ đặt khóa dành cho trình duyệt, giới hạn theo domain trên WeMap. Dữ liệu manifest ghi internal_only: không bật deploy công khai khi Quân chưa duyệt.

`npm run check:data`, `npm test`, `npm run build`, `node tests/release-http.mjs` kiểm dữ liệu, hợp đồng adapter, nhãn và HTTP. `npm run test:browser` kiểm bản xem trước, thao tác và fallback CDN tự động với cấu hình giả lập bằng Chrome sandbox; xem kết quả thực tế trong [PROGRESS](docs/PROGRESS.md). Ảnh/log của lần chạy mới nằm dưới `data/staging/atlas-qa/` nếu trình duyệt khởi tạo được.

### Rollback

Bản dữ liệu đang dùng vẫn là `hp-sites-20261218-1136`. Khi cần phục hồi bản dữ liệu 10:43 dùng `npm run build -- --sites1043`, và dùng `npm run build` để trở về 11:36. Khởi động lại máy chủ sau khi đổi phiên bản dữ liệu để làm mới danh sách tệp được phép phục vụ. Để phục hồi mã giao diện trước lượt 13:57, đối chiếu hash hiện tại với `data/staging/wemap-local-1357/patch-report.json`, giữ lại mọi thay đổi phát sinh sau đó. Bản gốc của sáu tệp đã có và kịch bản Chrome cũ được giữ dưới `data/staging/wemap-local-1357/baseline/`. Sao chép từng tệp về đúng đường dẫn tương ứng (src/app.js, src/wemap.js, src/views.js, src/atlas.css, src/domain.js, tests/wemap.test.mjs, tests/explorer.mjs); chuyển tests/local-sdk-sources.test.mjs vào thư mục staging riêng nếu nó vẫn nguyên vẹn, không xóa. Chạy lại kiểm thử và build. Không phục hồi chồng lên thay đổi mới. Không đổi dữ liệu khi chỉ rollback giao diện.

### Tổ chức mã

- `src/domain.js` kiểm manifest v1/v2, ánh xạ `businesses` thành `companies`, kiểm SHA-256, tra cứu mã và tính chỉ số. `src/wemap.js` quản lý SDK. `src/preview.js` vẽ bản xem trước. `src/app.js`, `views.js`, `icons.js` và `atlas.css` quản lý trạng thái và giao diện.
- `scripts/data/check.mjs` kiểm ảnh chụp đã có, không ghi đè dữ liệu. Muốn tái tạo GIS từ nguyên liệu cần Python với GDAL/GEOS theo [quy trình dữ liệu](docs/data/data-pipeline.md). CSV ở thư mục gốc được giữ riêng.
- `scripts/build.mjs` đưa sáu lớp theo manifest, gồm các phần đường theo mã, cùng manifest, hai tài liệu nguồn và mã giao diện vào bản chạy. `scripts/serve.mjs` phục vụ theo danh sách cho phép. Không có dịch vụ nghiệp vụ hoặc cơ sở dữ liệu.
- Các tài liệu giai đoạn 1–6 ghi lại trạng thái trước phê duyệt. Xem [PROGRESS](docs/PROGRESS.md) cho kết quả và hạn chế lần triển khai cục bộ.

## Điểm bắt đầu

1. [REVIEW.md](REVIEW.md) ghi các giới hạn dữ liệu và điều kiện phát hành.
2. [PRD](docs/PRD.md), [kiến trúc](docs/architecture/system-design.md), [wireframe](docs/design/wireframes.md) và [kế hoạch](docs/DEVELOPMENT-PLAN.md).
3. [QA dữ liệu](docs/data/data-quality-report.md) và [nguồn](docs/data/source-registry.md); xem các GeoJSON trong data/processed. Có thể mở bằng QGIS để kiểm tra trước mà không cần WeMap. Lớp dân số có CSV đi kèm. [Lệnh tái tạo và kiểm tra](docs/data/data-pipeline.md) không cần tải lại dữ liệu đã gói.
4. [Quy tắc agent](AGENTS.md), [kiểm thử ứng dụng sau duyệt](docs/TESTING-PLAN.md) và [tiến độ](docs/PROGRESS.md).

## Bản local v2 trước đây

Bản rollback v2 chọn `data/processed/local/manifest.json` bằng `npm run build -- --v2`. Bản này có 114 đơn vị, 101.454 way OSM duy nhất, 1.425 tiện ích và 26 điểm doanh nghiệp mẫu. Xem [kết quả và giới hạn](docs/PROGRESS.md). Sử dụng nội bộ.

## Tình trạng dữ liệu pilot v1

| Lớp | Đã có trong gói | Giới hạn |
|---|---:|---|
| Địa giới thành phố | 1 feature | GeoJSON nguồn cộng đồng; cần xác minh địa giới và quyền phát hành. |
| Xã/phường/đặc khu | 114 | Đủ mã theo danh mục; geometry không hoàn toàn trùng khít với ranh giới cấp thành phố. |
| Đường/ngõ | 1.123 feature | Pilot trong bốn ô nguồn; không phải 1.123 tên đường duy nhất. |
| POI | 163 điểm | Theo danh mục lọc pilot, không phải tổng địa điểm của Hải Phòng. |
| Dân số | 114/114 mã | Tổng 4.664.124 là quy mô sắp xếp 2025, không phải dân số hiện tại. |
| Doanh nghiệp | 3 điểm ứng viên | Có 1 địa chỉ đối chiếu được với danh sách công khai; tọa độ chưa được xác nhận qua khảo sát. |

**Lưu ý mở rộng:** đường, POI và doanh nghiệp phải hiển thị vùng phủ hoặc nhãn “Thí điểm”. Các tập dữ liệu phải được rà quyền sử dụng trước khi phát hành. Dữ liệu OSM cần attribution © OpenStreetMap contributors, ODbL. Không pub/deploy trong lần bàn giao này.
