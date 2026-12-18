# Khả thi và rủi ro

| Rủi ro | Tác động | Cách giảm | Dấu hiệu được qua cổng |
|---|---|---|---|
| Mã và tên trùng hoặc lệch mốc | Gán sai dân số | Join mã chuỗi; log unmatched; kiểm Hải Dương cũ và đảo | 114/114 mã, không trùng, tổng mốc đúng |
| Polygon cộng đồng chưa xác minh pháp lý/quyền tái phân phối | Rủi ro bản đồ và bản quyền | Đối chiếu danh mục chính thức, rà giấy phép trước khi công bố | Ghi rõ nguồn và điều kiện phát hành |
| Đường/POI pilot chưa phủ toàn TP | Phân tích lệch | Tải snapshot đầy đủ, crop, đối chiếu hai vùng đô thị, một xã và đảo; ghi khu vực chưa đánh giá | Báo phạm vi và tiêu chí lọc, có số mẫu |
| DN trùng tên, nhiều cơ sở, địa chỉ cũ | Đặt sai điểm hoặc đếm trùng | Đối chiếu mã pháp nhân/cơ sở và nguồn điểm; giữ trạng thái thiếu/chờ duyệt | Mỗi điểm vẽ có nguồn và mức chính xác |
| SDK/token hoặc WebGL không chạy | Demo thất bại | Spike lên SDK thật trước phát triển diện rộng; có trạng thái lỗi và chuẩn bị video demo sau khi chạy thật | Test trực tiếp đóng/mở lớp trên thiết bị demo |
| GeoJSON quá lớn | Chậm, treo mobile | Lazy load, gom cụm, xử lý theo viewport; benchmark trước chọn tiles | So cùng thiết bị và phiên bản dữ liệu |
| Không rõ yêu cầu phủ DN | Không qua nghiệm thu | Ghi tiêu chí mẫu, số lượng, khu vực và giới hạn; thống nhất với giảng viên | Có tiêu chí cụ thể hoặc ghi là blocker |

**Đề xuất:** khả thi cho MVP nghiên cứu theo khu vực. Chưa thể kết luận đủ độ phủ cho toàn bộ 6 lớp hay SDK đã hoạt động. Kiến trúc static-first nếu đạt ngân sách hiệu năng; không mua dịch vụ chỉ để đáp ứng thiết kế trên giấy.
