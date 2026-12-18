# Business rules

| ID | Quy tắc | Trường hợp kiểm tra |
|---|---|---|
| BR-01 | Phạm vi là thành phố Hải Phòng theo mốc địa giới 01/07/2025. Phân biệt xã, phường, đặc khu; không dùng quận/huyện cũ làm khóa. | Bạch Long Vĩ và Cát Hải vẫn là hai đối tượng riêng. |
| BR-02 | Khóa ghép dữ liệu hành chính là mã chuỗi 5 chữ số, thuộc mã cấp tỉnh 31. Không ghép trùng tên bằng suy đoán. | Mỗi mã có tối đa một bản ghi dân số cho một nguồn/mốc. |
| BR-03 | `null` là chưa biết, không tính mật độ và không hiển thị thành 0. Mật độ = dân số / diện tích km² > 0, chỉ khi phạm vi và mốc dữ liệu tương thích. | Thiếu diện tích → hiện “Chưa tính được”, không Infinity/NaN. |
| BR-04 | Ghi tên chỉ tiêu chính xác: “Quy mô dân số mốc sắp xếp 2025” nếu dùng bộ đó; không gắn nhãn “2026”, “hiện tại” hay “dân số theo thời gian thực”. | Popup/legend và trang nguồn đồng nhất về mốc. |
| BR-05 | “Đường/ngõ” là đối tượng từ nguồn thu thập, không phải các đường đang có sẵn trong lớp nền. Không tự đặt tên tuyến vô danh. | Khi tắt lớp roads, chỉ dữ liệu của dự án ẩn; nền có thể còn đường và phải giải thích trong chú giải. |
| BR-06 | POI và doanh nghiệp là hai lớp riêng; cả hai được đếm theo kết quả lọc và phạm vi xác định. Nếu một địa điểm có mặt ở cả hai lớp, không cộng hai lớp thành tổng cơ sở duy nhất. | Hai lớp cùng có một cửa hàng vẫn được trình bày là hai thống kê khác nhau. |
| BR-07 | Chỉ vẽ điểm doanh nghiệp có tọa độ và nguồn. Tọa độ xấp xỉ phải gắn độ chính xác; không đặt tọa độ giả hoặc tâm vùng cho bản ghi chưa định vị. | Một cơ sở chỉ có địa chỉ được giữ trong danh sách cần xác minh, không đếm là điểm map. |
| BR-08 | Hiển thị nguồn, mốc, attribution và vùng phủ của từng lớp. Chỉ gọi là đã khảo sát trong phạm vi mẫu được ghi nhận của đúng nguồn/lớp, không suy ra từ việc có vài điểm. | Không so sánh nếu nguồn, mốc, bộ lọc hoặc độ phủ không tương thích. |
| BR-09 | Mặc định chỉ đếm trong xã/phường được chọn nếu point-in-polygon hoặc khóa đã xác minh; không gán xã theo tên gần đúng. Phân biệt số trong dữ liệu, số khớp lọc và số trên viewport nếu UI có cả ba. | Điểm giáp ranh/ngoài polygon phải được đưa về hàng kiểm tra nguồn, không âm thầm ép mã. |
| BR-10 | Toàn bộ dữ liệu nghiệp vụ dùng WGS84 [kinh độ, vĩ độ]; diện tích/mật độ không tính trực tiếp từ độ vuông. | Test một điểm đại diện ở phía Hải Dương cũ và một điểm ở phía Hải Phòng cũ. |
| BR-11 | Không có token/SDK lỗi thì không báo WeMap đang hoạt động. Thông tin lớp và dữ liệu văn bản tải được vẫn có thể đọc; không dùng renderer thay thế để nghiệm thu. | Mở môi trường không token → thông báo rõ, không giả lập nền. |

## Diễn giải số đếm trong pilot (BR-08)

| Ca | Quan hệ với vùng phủ đã ghi nhận | Nhãn và giá trị |
|---|---|---|
| A | Khu vực không giao vùng phủ, hoặc chỉ chạm ranh mà không giao phần trong | “Chưa khảo sát”, không hiện số 0. Nếu chưa biết vùng phủ cũng không tự suy ra 0. |
| B | Vùng phủ chỉ bao một phần diện tích khu vực | Đếm trong phần giao, ghi “Trong phần đã khảo sát”. Kể cả khi phần giao không có kết quả, không báo số cho toàn xã hoặc tỷ lệ để so sánh toàn xã. |
| C | Khu vực nằm trong vùng đã khảo sát, nguồn đã tải và không có đối tượng khớp bộ lọc | “0 điểm khớp bộ lọc”, không diễn giải thành “0 doanh nghiệp ngoài thực tế”. |

Áp dụng riêng theo lớp, mốc và bộ lọc. Nếu nguồn, mốc, bộ lọc hoặc cách ghi nhận vùng phủ không tương thích, tắt chỉ số so sánh và giải thích vì sao.

Các BBOX trong pilot chỉ chỉ ra nơi đã truy vấn OSM, không chứng minh phủ kín. Đặc biệt, lớp doanh nghiệp chưa có footprint tin cậy: ghi “trong mẫu”, không coi một xã là đã khảo sát vì nằm trong BBOX. Điểm có địa chỉ đã đối chiếu nhưng tọa độ đại diện phải hiện đúng hai trạng thái, không gộp thành “Tọa độ đã xác minh”.
