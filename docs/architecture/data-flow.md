# Dòng dữ liệu

~~~mermaid
flowchart LR
  A[Tải snapshot nguồn] --> B[Lưu raw với URL, phiên bản, điều kiện dùng]
  B --> C[Đổi trường / chuẩn WGS84]
  C --> D[Kiểm geometry và lọc phạm vi Hải Phòng 31]
  D --> E[Chuẩn mã xã; ghép dân số; phân loại điểm và đường]
  E --> F{QA theo lớp}
  F -->|OK| G[processed + manifest + báo cáo coverage]
  F -->|Thiếu hoặc chưa rõ| H[Cách ly và ghi lỗi hoặc nhãn mẫu]
  H --> G
  G --> I[Loader trên web]
  I --> J[WeMap + thống kê trong phạm vi hợp lệ]
~~~

- Ranh: kiểm mã và loại đúng, xã/phường/đặc khu hợp lệ, hiển thị cả hai đặc khu, không mặc định bbox ngắn chỉ bao đất liền.
- Dân số: ghép 1–1 theo mã cấp xã trong cùng mốc hành chính; ghi thiếu/có chênh và không coi dữ liệu tái cơ cấu là dân số hiện tại.
- Mạng đường: lọc highway theo mục tiêu, giữ service=alley và các ngõ thuộc pipeline, clip sau khi có hình học đủ; không suy ra khả năng định tuyến chỉ từ một tập segment mẫu.
- POI: thu và phân loại các đối tượng đồng nhất; dùng điểm đại diện khi chỉ có polygon và gắn xuất xứ. Báo dạng đối tượng chưa trích/chi tiết chưa có.
- Doanh nghiệp: nhập địa chỉ có nguồn, kiểm tra điểm có đúng địa chỉ trước khi nâng trạng thái; chưa xác minh thì gắn nhãn hoặc để ngoài lớp theo PRD.
- Lần nạp và xử lý raw có thể chạy lại. Xuất manifest, kiểm tệp, rồi bàn giao một release nguyên tử; nếu không đạt, giữ lại bản trước và log lý do.

