# PRD · Market Research Hải Phòng

**Trạng thái** · Đã duyệt phát triển MVP cục bộ. Theo dõi kiểm thử tại [PROGRESS](PROGRESS.md).
**Phạm vi:** TP Hải Phòng mới sau hợp nhất Hải Dương, theo địa giới cấp xã từ 01/07/2025.

## 1. Vấn đề và mục tiêu

Một người khảo sát địa bàn hiện phải đổi qua lại giữa bản đồ, bảng dân số và danh sách doanh nghiệp. Hệ thống gom chúng vào một bản đồ để người dùng tìm một xã/phường/đặc khu, đọc bối cảnh dân cư và thấy các tuyến đường, tiện ích và doanh nghiệp đã thu thập. Giá trị chính là **so sánh, kiểm tra nguồn và đặt câu hỏi khảo sát tiếp**, không phải tự động đề xuất địa điểm đầu tư.

- **Người dùng chính:** sinh viên trình bày báo cáo; người khảo sát chọn vùng cần xem sâu hơn.
- **Người dùng phụ:** giảng viên kiểm tra đủ lớp, nguồn, mốc và mức phủ; thành viên nhóm cập nhật dữ liệu.
- **Hai luồng cốt lõi:** tìm theo địa danh → đọc dân số/mật độ → bật POI và doanh nghiệp; hoặc mở bản đồ → lọc tiện ích → chọn một điểm → kiểm tra nguồn và tọa độ.
- **Thành công bản đầu:** đủ sáu lớp theo đề, hiểu được lớp nào đầy đủ/lớp nào thí điểm, thao tác được trên laptop và điện thoại, và có một lần chạy WeMap thật để nghiệm thu.

## 2. Phạm vi dữ liệu và lớp hiển thị

| ID | Tên trên UI | Hiển thị | Trạng thái nghiên cứu |
|---|---|---|---|
| `province` | Địa giới thành phố | Viền Hải Phòng; giữ phần rời và đảo | Đã kiểm 1 đối tượng thành phố trong nguồn tham khảo |
| `wards` | Xã, phường và đặc khu | Viền/mặt vùng; bấm để chọn đơn vị | Đã khớp 114 mã: 67 xã, 45 phường, 2 đặc khu |
| `roads` | Đường, ngõ và ngách | Đường phân cấp, rõ hơn khi phóng to | Dữ liệu thí điểm; không đại diện cả địa bàn |
| `poi` | Điểm tiện ích | Điểm/cụm; lọc theo nhóm | Dữ liệu thí điểm; cho biết phạm vi và số điểm |
| `population` | Dân số | Màu phân cấp phủ trên polygon cấp xã; chọn số người hoặc mật độ có điều kiện | Khớp 114 mã với bảng quy mô dân số dùng cho kỳ sắp xếp; không phải số hiện thời |
| `companies` | Doanh nghiệp | Điểm/cụm; chi tiết nguồn địa chỉ/tọa độ | Dữ liệu thí điểm; không phải tổng doanh nghiệp đang hoạt động |

**Điều kiện đầu vào:** dùng [WeMap GL JS](https://docs.wemap.asia/web-sdk/guides) và token hợp lệ cho kiểm thử trực tiếp. Tách nguồn/chứa dữ liệu khỏi renderer. Quy ước trường vật lý và schema do tài liệu kỹ thuật/dữ liệu của dự án quyết định; ID lớp ở trên là giao diện giữa các phần.

## 3. Tính năng cần có · P0

1. Mở bản đồ đúng Hải Phòng; về toàn cảnh và tìm xã/phường/đặc khu.
2. Bật/tắt độc lập 6 lớp, có chú giải, mốc và nhãn độ phủ.
3. Đọc dân số của vùng được chọn; chọn chỉ tiêu khi đủ dữ liệu. Duy trì trạng thái “Chưa có dữ liệu” riêng với 0.
4. Lọc POI và doanh nghiệp đã thu thập; bấm điểm xem tên, địa chỉ nếu có, nguồn và mức xác minh tọa độ.
5. Thanh thông tin nguồn, attribution OSM, trạng thái tải/lỗi riêng từng lớp; đường dẫn đến báo cáo kiểm tra dữ liệu.
6. Trải nghiệm mobile, bàn phím, và xử lý thiếu token/WebGL trung thực; dữ liệu bảng nếu sẵn có vẫn đọc được.

**Ngoài phạm vi:** thu thập toàn bộ doanh nghiệp, định tuyến, dự báo dân số, điểm “tiềm năng” xếp hạng bằng dữ liệu thí điểm, hệ thống đăng nhập/quản trị, chế độ tự thu thập không giới hạn và công khai sản phẩm.

## 4. Phân mốc nghiệm thu

- **M1 · Lát cắt hành chính:** nguồn/manifest và mã hành chính thống nhất; địa giới, cấp xã, dân số; tìm/bấm xem một đơn vị.
- **M2 · Đủ sáu lớp:** thêm đường, POI, doanh nghiệp thí điểm; lọc, nguồn, chú giải, thông báo thiếu dữ liệu; hỗ trợ mobile.
- **M3 · Kiểm thử và demo:** test schema/đối chiếu số liệu, thao tác desktop/mobile, lỗi từng lớp và một phiên WeMap hợp lệ. Không đánh dấu phiên live là đạt nếu thiếu token.

Xem [luồng yêu cầu người dùng](product/user-stories.md), [quy tắc](product/business-rules.md), [tiêu chí nghiệm thu](product/acceptance-criteria.md), [backlog](product/feature-backlog.md), [đặc tả UI/UX](design/UI-UX-SPEC.md).
