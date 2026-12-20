# Kiểm định dữ liệu Atlas Hải Phòng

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

## Bản nội bộ hp-coverage-20261218-1011

Bản 10:11 ở data/processed/coverage1011/. Có 2.799 POI tại 113/114 đơn vị gồm 2.622 điểm © OpenStreetMap contributors theo ODbL 1.0 và 177 ứng viên cần rà soát từ Overture Maps Foundation, Meta và Microsoft theo CDLA-Permissive-2.0. Hai tệp tách riêng, ngày nguồn 16/12/2026. Xem https://www.openstreetmap.org/copyright và https://docs.overturemaps.org/attribution/#places. Toàn văn CDLA-Permissive-2.0.txt có trong bản chạy. Bạch Long Vĩ chưa có điểm đạt tiêu chí. Không suy ra mức cung ứng thực hay xếp hạng địa bàn.

128 điểm cơ sở tại 34 đơn vị bao gồm 30 điểm cũ, 88 điểm mới chỉ ghi nhận trên OSM, 6 điểm OSM có đối chiếu và 4 điểm theo hồ sơ lịch sử. Không xác nhận trạng thái hiện tại. Các bảng và workbook nội bộ không được phục vụ. Các mục dưới là lịch sử bản trước.

## Bản nội bộ hp-verified-20261218

Bản trước giữ cấu trúc v2 và sáu lớp. Tổng khi đó là 1.502 POI trong 18 nhóm ở 76 đơn vị và 30 điểm mẫu doanh nghiệp ở 19 đơn vị. Thêm 77 điểm tiện ích OSM và 4 điểm đại diện bên trong đa giác cơ sở công nghiệp OSM. Tình trạng hoạt động chưa xác nhận. Dùng bản trích Geofabrik ngày 16/12/2026, © OpenStreetMap contributors, ODbL 1.0. Bảng chợ, trường, y tế và hồ sơ doanh nghiệp chỉ dùng đối chiếu nội bộ. Không phát hành lại các workbook. Các tổng v2 và pilot phía dưới thuộc các bản trước.

## Bản local v2 · hp-local-2 · 18/12/2026

Nguồn đối chiếu là manifest đang phục vụ tại `./data/manifest.json`. Bản này chỉ dùng nội bộ. Vùng phủ dưới đây đếm đơn vị có ít nhất một đối tượng thuộc lớp.

| Lớp | Số lượng | Giới hạn |
|---|---:|---|
| Địa giới Hải Phòng | 1 | GeoVN tham khảo. Phần xã nằm ngoài hình thành phố khoảng 44,609 km², chiều ngược lại khoảng 52,984 km² theo EPSG:6933. |
| Cấp xã | 114 | 67 xã, 45 phường, 2 đặc khu. Không tự sửa hình. |
| Dân số | 114 mã, 4.664.124 người | Quy mô sắp xếp 2025. Mật độ theo diện tích hành chính. Còn 8 đơn vị có lưu ý khi so nguồn. |
| Đường | 101.454 way, 114/114 | 103.602 phần theo địa bàn. Không cộng các phần để suy ra số tuyến. 1.419 way có nhãn ngõ, thêm 997 theo tên. |
| Tiện ích | 1.425, 76/114 | 14 nhóm, 38 đơn vị có 0 điểm trong bản trích. Đã sàng lọc 1.436 → 1.433 → 1.425, giữ riêng 8 ứng viên gần trùng sau vòng lọc vùng. |
| Doanh nghiệp | 26 điểm mẫu, 18/114 | 96 đơn vị ngoài mẫu, hiển thị chưa khảo sát. Tọa độ đại diện phụ thuộc từng nguồn. Không suy rộng thành tổng số doanh nghiệp. |

Bản trích © OpenStreetMap contributors ngày 16/12/2026 theo ODbL 1.0 có phạm vi bao trùm hợp hình cấp xã. Mức độ lập bản đồ còn phụ thuộc đóng góp tại từng nơi. Không dùng số liệu để kết luận đã kiểm kê đầy đủ. Xem URL và điều kiện từng nguồn trong sổ nguồn và manifest.

---

## Biên bản kiểm tra dữ liệu pilot v1 lưu để đối chiếu

**Kết luận:** có dữ liệu thật cho cả sáu lớp để nhóm thử thiết kế hiển thị. Chưa đủ điều kiện nói “đã thu thập toàn Hải Phòng” hoặc dùng làm bản đồ địa giới pháp lý.

| Lớp | Kết quả | Điều kiện chưa đạt / giới hạn |
|---|---:|---|
| Ranh giới thành phố | 1 geometry hợp lệ | Bản tham khảo của nguồn cộng đồng; chưa trùng khít với hợp hình xã/phường. |
| Ranh giới cấp xã | 114/114 hợp lệ, 114 mã duy nhất | 67 xã, 45 phường, 2 đặc khu. Không thấy chồng lấn nội bộ vượt ngưỡng kỹ thuật; chưa chứng nhận hình học bằng bộ chính thống cùng phiên bản. |
| Quy mô dân số | 114/114 khớp mã, tổng 4.664.124 | Mốc sắp xếp 2025, không gọi là dân số hiện tại. Mật độ tính bằng diện tích hành chính. |
| Đường/ngõ | 1.123 features mẫu; 65 có tag ngõ `service=alley` | 4 ô chọn thử, không phải 1.123 tên đường khác nhau. Đường thiếu tên hoặc thiếu tag ngõ không được tự điền. |
| POI | 163 điểm mẫu có mã xã/phường | Chỉ một số nhóm tag; không lấy relations ở pilot, tên có thể trống; chưa rà trùng cơ sở giữa node và polygon. |
| Doanh nghiệp | 3 điểm mẫu; 1 địa chỉ có tài liệu đối chiếu, 2 vị trí ứng viên OSM | Không xác minh tình trạng hoạt động hay GPS thực địa. 10 địa chỉ công nghiệp có nguồn nằm ở hàng đợi, chưa có tọa độ nên không hiện bản đồ. |

### Kiểm tra định lượng

- Đã kiểm tra **1.518 features**, ký tự mã đơn vị, lon/lat, geometry đúng loại, tọa độ nằm trong dải địa lý Hải Phòng, tính hợp lệ GEOS, ID không trùng trong mỗi lớp và SHA-256 theo manifest.
- Bảng HPRSDP đối chiếu 13/13 giá trị dân số của các phường nêu trong Bảng 10: Hồng Bàng, Ngô Quyền, Gia Viên, Lê Chân, An Biên, Đông Hải, An Dương, An Hải, Thủy Nguyên, Hòa Bình, Nam Triệu, Bạch Đằng, Lưu Kiếm. Đây là đối chiếu một phần, không thay cho kiểm từng đơn vị từ hồ sơ nguồn. Tổng diện tích các hàng đã làm tròn là 3.194,73 km² so với 3.194,72 km² thành phố trong nghị quyết; không ép làm khít.
- Sau khi chiếu đồng diện tích EPSG:6933, phần hợp hình các xã vượt ra ngoài polygon thành phố khoảng **44,61 km²**; phần polygon thành phố không nằm trong hợp hình xã khoảng **52,98 km²**. Cột diện tích hành chính không lấy từ số đo này. Giữ cả hai lớp để truy vết; trước bản nộp cần đối chiếu phiên bản địa giới cùng mốc, đặc biệt ven biển và đảo. Không dùng phép chứa polygon để kết luận pháp lý.
- 166 điểm (POI + doanh nghiệp) đều khớp duy nhất một geometry cấp xã trong bộ pilot. Điều này chỉ kiểm tra logic nối không gian, không thay cho xác minh chính xác vị trí.
- Mẫu trung tâm ở cả hai phần Hải Phòng và Hải Dương cũ, cùng hai ô công nghiệp. Không có đủ quan sát để xếp hạng toàn thành phố theo mật độ thị trường; không biến địa bàn ngoài mẫu thành giá trị 0.
- Không gọi SDK WeMap, không chạy web, không thử đăng ký/đăng nhập. “Qua QA dữ liệu” ở đây không đồng nghĩa “ứng dụng WeMap đã hoạt động”.

### Kết quả trước khi nộp

1. Chốt bộ địa giới tỉnh + cấp xã cùng mốc và quyền sử dụng.
2. Thu đường/POI phủ thành phố từ bản trích OSM có ngày; log tỷ lệ theo xã/phường và hạn chế vùng đảo.
3. Mở rộng doanh nghiệp từ nguồn có địa chỉ công khai; giữ trạng thái xác minh tọa độ và có mẫu cả hai vùng cũ.
4. Chỉ sau khi ứng dụng được giao triển khai mới kiểm tra token WeMap, bật/tắt lớp, legend, fit bounds, độ đọc trên điện thoại và dữ liệu tải lỗi.
