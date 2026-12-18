# Luồng hệ thống và test biên

~~~mermaid
sequenceDiagram
  participant UI
  participant L as Layer loader
  participant M as Map adapter
  participant W as WeMap
  UI->>L: Tải manifest và dữ liệu mặc định
  UI->>M: Khởi tạo một lần với cấu hình client
  M->>W: Nạp style / bản đồ nền
  L-->>UI: Trạng thái dữ liệu từng lớp
  alt SDK + dữ liệu sẵn sàng
    W-->>M: load / style.load theo lifecycle
    UI->>M: Đăng ký các source/layer đủ điều kiện
    UI->>M: Bật/tắt/lọc và fit theo phạm vi
    M-->>UI: Trả feature được chọn
  else thiếu token, SDK hoặc lớp lỗi
    M-->>UI: Báo lỗi bản đồ riêng
    L-->>UI: Báo lỗi dữ liệu riêng
  end
  UI->>M: Huỷ listener và map khi rời view
~~~

- Hai nhánh chạy độc lập: đợi đồng thời dữ liệu và map load trước addSource/addLayer; không gọi lặp khi chỉ thay filter hoặc toggle. Nếu thay style, đồng bộ idempotent trong lifecycle; tránh listener trùng. URLs nội bộ được sinh từ release manifest.
- Khi người dùng tắt một lớp trong lúc tải, không bật lại ngoài ý muốn khi gói tin về. Chống race khi di chuyển/thay filter nhanh: phiên bản request hoặc AbortController; dọn request khi rời view.
- Slide báo cáo phải tách 404 data, token không hợp lệ, SDK bị chặn mạng, và WebGL không hoạt động. Trường hợp không có token báo “chưa chạy smoke test WeMap thật”, không thay SDK rồi đánh dấu đạt.
- Test bài xấu: mã xã cùng tên nhưng khác code, một file lỗi, một lớp sample với vùng không được phủ, một company có nhiều cơ sở, ngoài ranh và các đảo nhỏ.

