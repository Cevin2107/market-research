# Danh mục nguồn dữ liệu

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

## hp-osm-20261218-1218 · bản nội bộ trước (bổ sung OSM Overpass)

Cha: hp-sites-20261218-1136 (SHA-256 manifest e7f1aa9c…ec86eb). Tỉnh, xã, dân số, đường, Overture và sites-cdla giữ nguyên từng byte; `poi.geojson` và `businesses.geojson` chỉ nối thêm điểm mới sau phần cũ.

| Mã nguồn | Nguồn và cách sử dụng | Quyền sử dụng và giới hạn |
|---|---|---|
| OSM_OVERPASS_1218 | [Overpass API](https://overpass-api.de/api/interpreter) (mirror [maps.mail.ru](https://maps.mail.ru/osm/tools/overpass/api/interpreter) khi máy chủ chính quá tải), 123 truy vấn theo bbox từng xã, `osm_base` 2026-12-18T14:18:18Z → 15:33:19Z. SHA-256 từng phản hồi, bbox, endpoint và quy tắc lọc trong `manifest.sources.OSM_OVERPASS_1218`; phản hồi thô ở `data/staging/osm1218/` (không phát hành). Thêm 880 POI (POI 2.799 → 3.679, 121 nhóm) và 294 điểm cơ sở doanh nghiệp (144 → 438; 48 → 62 đơn vị), trong đó 179 điểm là cửa hàng/chi nhánh thương hiệu trùng đối tượng với POI (`related_poi_id`, chỉ tính một lần: 3.929 địa điểm sau khử liên kết). Rà từng xã: `data/processed/osm1218/coverage-114.csv`. | © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dữ liệu cộng đồng, chưa xác minh thực địa; doanh nghiệp là `verification: osm_candidate`, `operating_status: unknown`, không phải danh bạ pháp nhân. Không giữ điện thoại, email, website, `contact:*`; `operator` chỉ giữ khi là tổ chức. Độ phủ không đều: phường trung tâm Hải Phòng cũ dày, 60 xã vẫn dưới 10 POI, 52 đơn vị chưa có điểm doanh nghiệp, Bạch Long Vĩ 0 POI. |

Dùng `npm run build -- --sites1136` để phục hồi bản 11:36, `npm run build` để dùng bản này.

## hp-sites-20261218-1136 · bản nội bộ trước

144 điểm cơ sở tại 48/114 đơn vị. Thêm Đức Minh, Vincom Royal Island, V52 và kho CFS Maersk từ OSM (© OpenStreetMap contributors, ODbL 1.0). Tệp sites-cdla.geojson riêng có thêm khu nhà xưởng Huazhong từ Meta, Overture Maps Foundation (CDLA-Permissive-2.0). Hồ sơ HEZA ghi nhận Fu Ming thuê một phần khu đất. Chưa xác minh hoạt động hiện tại. Không dùng để đếm pháp nhân.

9 liên kết với 2.799 POI cho 2.934 điểm sau khi trừ các liên kết đã biết. Đơn vị chưa có mẫu không đồng nghĩa không có cơ sở. Năm lớp khác giữ nguyên. Nguồn và SHA trong manifest, URL hồ sơ trên từng điểm. Dùng `npm run build -- --sites1043` để phục hồi dữ liệu 10:43 và `npm run build` để trở về 11:36.

### Lịch sử các bản trước

## hp-sites-20261218-1043 · bản nội bộ

139 cơ sở tại 44 đơn vị, trong đó 128 điểm từ bản 10:11 được giữ nguyên. Thêm ba nhà máy theo hồ sơ lịch sử, bốn điểm giao dịch hoặc bán lẻ OSM, ba cửa hàng cùng hệ thống Điện máy XANH và một nhà máy đối chiếu theo Overture. Trạng thái hiện tại chưa xác nhận. Bảy điểm liên kết POI chỉ tính một lần khi gộp theo ID, tổng 2.931 bản ghi sau khử trùng liên lớp. Đây không phải số pháp nhân.

Dữ liệu OSM theo ODbL 1.0, © OpenStreetMap contributors. Tệp sites-cdla.geojson tách riêng bốn điểm từ Overture Maps Foundation, Microsoft và Meta, CDLA-Permissive-2.0. Tham chiếu địa điểm theo từng điểm. Không phân phối hồ sơ gốc. Điểm Hồng Trí dùng đối chiếu ĐTM 2023, EPSG:9209 suy định, diện tích lệch 1,35%. Các phần sau mô tả những bản trước.

## Bản nội bộ hp-coverage-20261218-1011

Bản 10:11 ở data/processed/coverage1011/. Có 2.799 POI tại 113/114 đơn vị gồm 2.622 điểm © OpenStreetMap contributors theo ODbL 1.0 và 177 ứng viên cần rà soát từ Overture Maps Foundation, Meta và Microsoft theo CDLA-Permissive-2.0. Hai tệp tách riêng, ngày nguồn 16/12/2026. Xem https://www.openstreetmap.org/copyright và https://docs.overturemaps.org/attribution/#places. Toàn văn CDLA-Permissive-2.0.txt có trong bản chạy. Bạch Long Vĩ chưa có điểm đạt tiêu chí. Không suy ra mức cung ứng thực hay xếp hạng địa bàn.

128 điểm cơ sở tại 34 đơn vị bao gồm 30 điểm cũ, 88 điểm mới chỉ ghi nhận trên OSM, 6 điểm OSM có đối chiếu và 4 điểm theo hồ sơ lịch sử. Không xác nhận trạng thái hiện tại. Các bảng và workbook nội bộ không được phục vụ. Các mục dưới là lịch sử bản trước.

## Bản nội bộ hp-verified-20261218

Bản trước giữ cấu trúc v2 và sáu lớp. Tổng khi đó là 1.502 POI trong 18 nhóm ở 76 đơn vị và 30 điểm mẫu doanh nghiệp ở 19 đơn vị. Thêm 77 điểm tiện ích OSM và 4 điểm đại diện bên trong đa giác cơ sở công nghiệp OSM. Tình trạng hoạt động chưa xác nhận. Dùng bản trích Geofabrik ngày 16/12/2026, © OpenStreetMap contributors, ODbL 1.0. Bảng chợ, trường, y tế và hồ sơ doanh nghiệp chỉ dùng đối chiếu nội bộ. Không phát hành lại các workbook. Các tổng v2 và pilot phía dưới thuộc các bản trước.

## Bản local v2 · hp-local-2

Bản chạy nội bộ sử dụng các nguồn trong `data/manifest.json`. Các phần mô tả bốn ô truy vấn và ba điểm mẫu bên dưới thuộc pilot v1.

- OSM_FULL dùng [Geofabrik Việt Nam ngày 16/12/2026](https://download.geofabrik.de/asia/vietnam/vietnam-261216.osm.pbf), © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Điều kiện highway, tên ngõ, nhãn ngõ, 14 nhóm tiện ích và kiểm tra trùng nằm ở `sources.OSM_FULL`. Mỗi đối tượng có đường dẫn OSM. Phạm vi theo mã ở `coverage_by_ward`.
- Doanh nghiệp gồm 26 điểm mẫu. Nguồn gồm OSM, tài liệu địa phương, đơn vị vận hành và Global Energy Monitor (CC BY-NC-SA). Đối chiếu đường dẫn địa chỉ, tọa độ và ghi chú vị trí từng điểm. Chưa xác nhận quyền tái phát hành đồng nhất. HEZA chỉ để tham chiếu nội bộ, không phát hành workbook hoặc coi một dự án là một pháp nhân.
- Địa giới và dân số giữ mốc 2025, nguồn GeoVN và Địa Chỉ Việt như dưới đây. Bản xem trước và WeMap sử dụng cùng lớp dữ liệu cục bộ.

## Tài liệu nguồn ban đầu và pilot v1

Phạm vi cố định của bản khảo sát: **TP Hải Phòng sau sắp xếp 2025**, gồm Hải Phòng cũ và Hải Dương cũ; địa giới hành chính phân thành hai cấp. Ngày thu thập tệp mẫu: **18/12/2026 theo giờ Việt Nam**. Ngày thu thập không phải ngày hiệu lực hay ngày thống kê của mọi lớp.

| Mã nguồn | Nguồn và cách sử dụng | Quyền sử dụng và giới hạn |
|---|---|---|
| LEGAL_202 | [Nghị quyết 202/2025/QH15, bản công bố Chính phủ](https://baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm). Đối chiếu cấp tỉnh: 3.194,72 km², quy mô dân số 4.664.124 người. | Văn bản xác định phạm vi, không phải tệp tọa độ hoặc kết quả thống kê hiện tại. |
| LEGAL_1669 | [Nghị quyết 1669/NQ-UBTVQH15, Cổng TTĐT Chính phủ](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1669-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-thanh-pho-hai-phong-nam-2025-119250616193209667.htm). Đối chiếu danh mục: 67 xã, 45 phường, 2 đặc khu. | Không suy ra tọa độ từ nội dung sắp xếp; một số trường hợp tách một phần đơn vị cũ. |
| LEGAL_19 | [Quyết định 19/2025/QĐ-TTg](https://vanban.chinhphu.vn/?classid=1&docid=214409&pageid=27160). Mã thành phố `31`, mã xã/phường/đặc khu gồm 5 ký tự số. | Mã là khóa nối dạng chuỗi, không nối theo tên. Đối chiếu mốc đổi tên/loại về sau nếu đổi phạm vi dự án. |
| ADMIN_GEOVN | [GeoVN](https://github.com/truongdinh018/GeoVN), [tỉnh](https://raw.githubusercontent.com/truongdinh018/GeoVN/main/data/provinces.geojson), [cấp xã mã 31](https://raw.githubusercontent.com/truongdinh018/GeoVN/main/data/wards/31.geojson), [metadata upstream](https://raw.githubusercontent.com/truongdinh018/GeoVN/main/data/source.json). Gói chỉ giữ Hải Phòng. So sánh trực quan với [bản đồ số Hải Phòng được TP giới thiệu](https://cathai.haiphong.gov.vn/ban-do-so-thanh-pho-hai-phong/ban-do-so-thanh-pho-hai-phong-838365). | Bản sao phân phối cộng đồng, không chứng nhận địa giới. [Kho upstream](https://github.com/thanglequoc/vietnamese-provinces-database) có giấy phép MIT ở cấp dự án, không mặc định mọi dữ liệu gốc đều được tái công bố; xác minh quyền và hình học cùng phiên bản trước khi công khai. |
| POP_DCV | [ChuongKT / Địa Chỉ Việt, bảng CSV](https://github.com/HuyChuong/vietnam-administrative-units/blob/main/data/xa.csv). Lọc `ma_tinh=31`; nối `ma_xa` với mã GeoVN. Tham chiếu bổ sung: [Kế hoạch tái định cư HPRSDP, Bảng 10](https://cdn.haiphong.gov.vn/gov-hpg/1/tintuc/2026/5/5.-hprdp-rp_final_vn-clean-639143667707971687.pdf#page=78) cho 13 phường. | [CC BY 4.0 của bộ CSV](https://github.com/HuyChuong/vietnam-administrative-units/blob/main/LICENSE). Ghi tác giả, URL, giấy phép và thay đổi (lọc, ghép, đổi schema, tính mật độ). Trường số liệu là quy mô dân số phục vụ sắp xếp 2025; không phải điều tra dân số 2026. |
| OSM_PILOT | [OpenStreetMap](https://www.openstreetmap.org/), 4 ô tải API bản đồ nhỏ, lưu URL và SHA-256 trong `data/raw/snapshot-checksums.json`. Đường từ `highway`; POI từ nhóm tag chọn lọc; 3 điểm công ty từ đối tượng có tên đã đặt trên OSM. | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); hiển thị [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Giữ xuất dữ liệu dẫn xuất OSM riêng; không gắn giấy phép code lên các lớp dữ liệu. Tag có thể thiếu/sai; không xem kết quả là danh sách đầy đủ. |
| HP_HONG_PHAT | [Danh sách công bố trên cổng Hải Phòng, dòng 160](https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/2/ke-hoach-gtclqg-13-2-2025-_7_.signed638753801075371761.pdf#page=11). Đối chiếu tên và địa chỉ 94 Trần Phú của điểm Hồng Phát. | Chỉ xác nhận đối chiếu địa chỉ công bố, không xác minh GPS tại chỗ hay tình trạng hoạt động hiện tại. |
| HP_INDUSTRY | [Danh sách địa điểm doanh nghiệp do cơ quan Hải Phòng công bố](https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2026/9/1.-gui-so-ban-nganh-de-xuat-cncl-dx.signed639252607610709129.pdf#page=9); [HEZA, danh mục KCN](https://heza.gov.vn/kcn/); [HEZA Work, doanh nghiệp trong KCN/KKT](https://hezaworks.vn/doanh_nghiep/dscty). | 10 địa chỉ làm hàng đợi đọc soát, không phát sinh tọa độ khi chưa có chứng cứ; HEZA không phải danh bạ mọi công ty. Chỉ thông tin doanh nghiệp, không lấy điện thoại cá nhân, tên người liên hệ hoặc thông tin nội bộ. |
| OSM_FULL | [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html), đường mở rộng đến quy mô thành phố. | Chưa chạy bản toàn thành phố. Tải trọn bản có ngày và kiểm checksum trước khi cắt; không dùng tệp PBF dở. © OpenStreetMap contributors, ODbL 1.0. |

Tài liệu tích hợp hiển thị: [WeMap GL JS](https://docs.wemap.asia/web-sdk/guides). WeMap cung cấp SDK hiển thị, không phải nguồn của các tệp GeoJSON trong gói; không gán nguồn WeMap cho dữ liệu do OSM hoặc GeoVN cung cấp.
