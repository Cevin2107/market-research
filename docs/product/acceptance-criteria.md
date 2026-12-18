# Tiêu chí nghiệm thu · Bản đầu

Đây là tiêu chí phải chạy khi triển khai, **không phải kết quả kiểm thử đã đạt**.

| ID | Thiết lập / thao tác | Kết quả phải thấy |
|---|---|---|
| AC-01 | Mở app ở trạng thái mặc định, token hợp lệ. | WeMap thật hiển thị Hải Phòng mới; toàn cảnh và nút định vị các khu xa hoạt động. Chú giải không che attribution. |
| AC-02 | Tìm tên có/không dấu: `Bạch Long Vĩ`/`Bach Long Vi`; thử `Hai Duong`; chọn đúng kết quả. | Trả đúng loại đơn vị + tên trong nguồn, focus vùng đúng, phần chi tiết đồng bộ, không lẫn Hải Dương cũ với phường Hải Dương. |
| AC-03 | Bật/tắt lần lượt `province`, `wards`, `roads`, `poi`, `population`, `companies`. | Mỗi lớp có hiệu lực riêng. Tắt `wards` không tắt `population`; tắt lớp đường không buộc phải xóa đường nền WeMap. Không đổi camera khi chỉ bật/tắt. |
| AC-04 | Một mã có dân số/diện tích; một fixture thiếu diện tích rồi thiếu dân số. | Màu/giá trị khớp legend; hai số liệu thật có mốc; mật độ đúng; thiếu không bị hiển thị 0 hoặc tham gia dải màu. |
| AC-05 | Phóng to vùng có đường trong mẫu; lọc POI và bấm một điểm/cụm. | Đường lớn/nhỏ phân biệt; POI đúng bộ lọc; cụm phóng ra hoặc cho danh sách; một điểm hiện tên, nhóm và nguồn. |
| AC-06 | Mở doanh nghiệp có tọa độ xác minh, tọa độ xấp xỉ và bản ghi chưa định vị. | Hai bản ghi có tọa độ hiện nhãn tương ứng; nếu chỉ đối chiếu được địa chỉ, phải hiện “Địa chỉ đã đối chiếu · tọa độ đại diện”, không báo xác minh tọa độ; bản ghi thiếu không xuất hiện trên map, không đếm chung với điểm đã vẽ, không lộ dữ liệu cá nhân. |
| AC-07 | Xem menu nguồn và đối chiếu manifest. | Có nguồn, mốc, số bản ghi và trạng thái đầy đủ/mẫu/chưa có; attribution WeMap/OSM tôn trọng điều khoản nguồn. |
| AC-08 | Giả lập 404 của một lớp; lọc không có kết quả; thử lại. | Có lỗi theo đúng lớp, các lớp khác vẫn hoạt động. “Không khớp bộ lọc” khác “Chưa có dữ liệu”. Nút thử lại không tạo source/layer trùng. |
| AC-09 | Chạy kiểm tra dữ liệu trước build. | Geometry hợp lệ; ID duy nhất; mã xã ghép 114/114 với bộ đã chọn; kiểm tọa độ đảo ngược/ngoài phạm vi. Nếu dùng bộ quy mô 2025 đang xét thì đối chiếu tổng 4.664.124. Không kéo ràng buộc tổng này sang mốc khác. |
| AC-10 | Chạy trình duyệt desktop 1440 px và viewport mobile 390 px và hồi quy ở 360 px; thử Tab/Enter/Esc, panel mở và đóng. | Không cuộn ngang; nút có tên và focus; chữ thường trên nền trắng đạt ít nhất 4,5:1 (kiểm token navy `#14283F` và nâu `#B45309`); panel không che attribution vĩnh viễn; vẫn thao tác lớp, zoom và đọc chi tiết. |
| AC-11 | Gỡ token / giả lập token sai hoặc WebGL hỏng. Sau đó dùng token hợp lệ chạy lại. | Không rò token, không nhận nhầm fixture là live. Trạng thái lỗi dễ hiểu; kiểm thử live chỉ đánh dấu đạt khi bản đồ và lớp hiện trong phiên thật. |
| AC-12 | Chạy lệnh cài đặt, chuẩn hóa dữ liệu, test và build theo README trên checkout sạch. | Các lệnh tái lập được; ghi phiên bản, phạm vi dữ liệu, lỗi còn mở. Không phụ thuộc file tải thủ công mà README không nhắc. |


### Kiểm thử ranh giới vùng phủ pilot (BR-08)

| ID | Thiết lập / thao tác | Kết quả phải thấy |
|---|---|---|
| AC-13A | Chọn xã nằm ngoài vùng pilot, rồi chọn fixture chỉ chạm đường biên vùng phủ. | Cả hai hiện “Chưa khảo sát”, không có số 0. |
| AC-13B | Chọn xã cắt qua ranh giới pilot; đặt một điểm được ghi nhận bên trong phần giao, một điểm bên ngoài phần giao. | Chỉ đếm điểm trong phần giao, nhãn “Trong phần đã khảo sát”; không thể hiện mật độ/tỷ lệ đại diện toàn xã. Đổi bộ lọc thành không khớp vẫn ghi phạm vi phần giao, không gán 0 cho toàn xã. |
| AC-13C | Chọn xã nằm hoàn toàn trong vùng đã khảo sát, lớp tải thành công; chọn bộ lọc không có điểm khớp. | Hiện “0 điểm khớp bộ lọc”; không hiển thị hoặc diễn giải “0 doanh nghiệp”. |
| AC-13D | Chọn hai vùng với khác nguồn, mốc, bộ lọc hoặc vùng phủ không tương thích (tạo từng cặp riêng). | Không hiện bảng xếp hạng/tỷ lệ so sánh; giải thích trường nào chưa tương thích. |

Mẫu ghi kết quả: `AC-xx | môi trường | kịch bản | đạt/không đạt/chưa kiểm | ảnh/log/lệnh | lỗi nếu có`.

**AC-13E:** Chọn xã nằm trong cửa sổ truy vấn OSM nhưng lớp doanh nghiệp chưa có footprint xác minh. Chỉ đếm “trong mẫu”, không tự áp dụng ca C; nếu điểm có địa chỉ đối chiếu, nhãn vẫn giữ “tọa độ đại diện”.
