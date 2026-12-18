# UI/UX spec · Bản đồ Market Research Hải Phòng

## 1. Định hướng

Phong cách bản đồ phân tích, không tập trung vào trang giới thiệu. Đường bờ/ranh giới, màu dân số và dấu điểm là nội dung chính. Dùng Atlas sáng theo [Design system](DESIGN-SYSTEM.md): nền `#F3F6F8`, panel trắng `#FFFFFF`, chữ navy `#14283F`, chọn/nhấn bằng teal `#087F8C`, bo 8–10 px, không gradient hay glass. Dùng Be Vietnam Pro, fallback Segoe UI. Dân số dùng ramp xanh lam `#DEEBF7` / `#C6DBEF` / `#9ECAE1` / `#4292C6` / `#084594`; POI hình tròn màu amber `#B45309`, doanh nghiệp hình vuông màu tím `#6D28D9`, cả hai có halo sáng. Không dùng card KPI không nguồn hoặc trang dashboard dày đặc chắn bản đồ.

## 2. Cấu trúc và ưu tiên

| Vị trí | Nội dung | Tương tác |
|---|---|---|
| Thanh trên | “Market Research Hải Phòng”; phụ đề “Địa giới sau sắp xếp 2025”; mở nguồn | Tra cứu luôn dễ tiếp cận; header không làm mất diện tích map |
| Thanh tra cứu | Trường tìm xã/phường/đặc khu, gợi ý có loại đơn vị | Gõ không dấu; Enter chọn gợi ý; Esc đóng; nút xóa |
| Bảng lớp | 6 dòng; mỗi dòng có icon, tên, trạng thái nguồn và công tắc. Lọc theo nhóm xuất hiện dưới POI/doanh nghiệp nếu mở | Bật/tắt độc lập, không tự đổi zoom. Mở/chọn lớp không xóa bộ lọc đang đặt |
| Bản đồ | WeMap, nhãn đơn vị theo zoom, điểm/cụm, zoom +/- và về toàn cảnh | Chọn vùng hoặc điểm, các mốc đảo là nút điều hướng riêng |
| Chi tiết | Tên + loại, dữ liệu liên quan, nguồn/mốc, thông tin độ phủ | Chọn đối tượng khác thay nội dung; có nút đóng; không gây modal trước mọi thao tác |
| Chú giải | Dải dân số hoặc mật độ, mức thiếu, đường, màu/hình POI/doanh nghiệp | Chỉ chú giải lớp đang bật; không gắn giá trị 0 cho lớp thiếu |

## 3. Desktop và mobile

- **Desktop:** header 56–64 px; sidebar bên trái 320 px; bản đồ lấp phần còn lại. Panel chi tiết bên phải 340 px chỉ xuất hiện khi chọn đối tượng. Khi mở/đóng panel, cập nhật padding và pan nếu cần để giữ đối tượng trong vùng bản đồ còn thấy, không nhảy zoom vì thao tác đó. Giữ nút nguồn, thang tỷ lệ và attribution.
- **Mobile ≤ 720 px (đề xuất):** map vẫn mở toàn màn hình còn lại; tra cứu gọn trên; nút “Lớp dữ liệu” mở một bottom sheet duy nhất. Kiểm thử ở 390 px và hồi quy hẹp ở 360 px. Ba mức: thu gọn (chỉ nút và tóm tắt), giữa (lớp/chi tiết), đầy khi đọc nguồn; luôn có cách đóng không cần kéo. Chi tiết đối tượng thay ngăn dưới, không chồng hai sheet. Dự phòng safe-area; map controls tách khỏi vị trí ngón cái và nút đóng.
- **Mặc định:** bật `province`, `wards`; dân số/đường/POI/doanh nghiệp có thể bật riêng. Ưu tiên vào bản đồ sạch; nếu thêm preset “Dân số” hoặc “Tiện ích”, chỉ áp dụng khi người dùng bấm rõ ràng, có về mặc định.
- **Khả năng tiếp cận:** nút chạm tối thiểu 44×44 px theo quy chuẩn thiết kế dự án; chữ navy hoặc nâu trên trắng đạt tối thiểu 4,5:1, focus nhìn thấy, nhãn công tắc cho từng lớp, trạng thái không chỉ phân biệt bằng màu. Một danh sách kết quả hoặc panel chi tiết cung cấp lối bàn phím cho các lựa chọn chính, không buộc tab vào thông tin chỉ có trên canvas.

## 4. Chữ hiển thị và trạng thái

| Tình huống | Nội dung/UI gợi ý |
|---|---|
| Lớp đủ dữ liệu theo nguồn | “114 đơn vị · mốc sắp xếp 2025”, kèm nguồn; không gọi là “cập nhật hôm nay” |
| Lớp mẫu | “Thí điểm” + phạm vi và số đối tượng đã thu thập |
| Ngoài vùng phủ pilot | “Chưa khảo sát”; không hiện số 0. |
| Chỉ một phần khu vực có độ phủ | “Trong phần đã khảo sát” kèm số đếm và vùng phủ; không hiển thị tỷ lệ đại diện toàn khu. |
| Trong vùng đã khảo sát, lọc không khớp | “0 điểm khớp bộ lọc” + “Xóa bộ lọc”; không ngụ ý không có doanh nghiệp thật. |
| Thiếu mốc hoặc giá trị | “Chưa có dữ liệu”; mật độ thiếu diện tích: “Chưa tính được” |
| Một lớp tải lỗi | “Không tải được lớp [tên]” + thử lại; vẫn dùng các lớp khác |
| Chưa có token / SDK không khởi tạo | “Chưa cấu hình WeMap” hoặc “Không kết nối được bản đồ”; không render bản đồ giả. Giữ mục nguồn và phần dữ liệu đã tải khác nếu dùng được |
| Điểm tọa độ xấp xỉ | Nhãn “Vị trí xấp xỉ” và cách lấy; bản ghi chưa xác minh không giả làm điểm chính xác |

## 5. Kịch bản demo ưu tiên

Vào toàn cảnh → tìm một đơn vị thuộc Hải Dương cũ → chọn Dân số, đọc mốc → bật POI, lọc một nhóm → bật Doanh nghiệp, mở điểm có nguồn tọa độ → đổi sang Cát Hải/Bạch Long Vĩ → mở bảng nguồn. Trên điện thoại lặp lại tìm vùng và bật lớp, không thao tác bằng hover.

**Phạm vi thí điểm:** các ô BBOX chỉ là cửa sổ truy vấn OSM, không chứng minh đã khảo sát phủ kín; chỉ dùng nhãn vùng “đã khảo sát” khi nguồn có độ phủ xác minh được. Doanh nghiệp chưa có vùng phủ tin cậy: luôn gắn “trong mẫu”, kể cả trong BBOX. Điểm có địa chỉ đã đối chiếu nhưng tọa độ đại diện phải hiện đúng “Địa chỉ đã đối chiếu · tọa độ đại diện”.
