# Backlog

| ID | Ưu tiên | Việc | Phụ thuộc | Hoàn thành khi |
|---|---|---|---|---|
| MAP-01 | Must | WeMap live spike | M0 + token | Nền và 2 geometry tương tác được |
| GIS-01 | Must | Chốt hình học và làm rõ lệch vùng phủ | M0 | Rà địa giới thành phố/xã cùng mốc, không che sai lệch |
| GIS-02 | Must | Cắt đường/POI từ OSM snapshot | GIS-01 | Ngõ, đa giác biên, ghi độ phủ và attribution |
| GIS-03 | Must | Danh mục và điểm DN | M0 | Nguồn riêng cho địa chỉ và điểm, số đã xác minh/còn thiếu |
| UI-01 | Must | Bố cục và sáu lớp | MAP-01 | Công tắc độc lập, legend, responsive |
| UI-02 | Must | Tìm, lọc, xem chi tiết | UI-01 + GIS | Cả có dấu/không dấu, null và lỗi hỗ trợ |
| ANA-01 | Should | Phân tích khu vực | GIS + UI | So sánh cùng mốc/độ phủ, đơn vị rõ |
| QA-01 | Must | Nghiệm thu và báo cáo | Các mốc trên | Test từ bản clean, log và kịch bản demo |
| ANA-02 | Could | Chọn vùng tùy ý, xuất bảng | Sau MVP | Có nhu cầu và dữ liệu tương thích |
| OPS-01 | Won’t cho MVP | Quản trị, dự báo, production | — | Chỉ xét theo yêu cầu khác |
