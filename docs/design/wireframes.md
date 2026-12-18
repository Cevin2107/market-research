# Wireframes · Wireframe chữ

## Desktop · Toàn cảnh / điều khiển lớp

```text
┌─ Market Research Hải Phòng · Địa giới sau sắp xếp 2025 ───── Nguồn dữ liệu ─┐
│ [ Tìm xã/phường/đặc khu________________ ]                               │
├─ LỚP DỮ LIỆU (300–340 px) ───────────┬─ BẢN ĐỒ WEMAP ─────────────────────┤
│ on   Địa giới thành phố              │                          [+] [−]  │
│ on   Xã, phường và đặc khu           │      ranh / vùng / điểm          │
│ off  Đường, ngõ và ngách · Thí điểm  │                     [Toàn cảnh]  │
│ off  Điểm tiện ích · Thí điểm       │                                  │
│ off  Dân số                          │                                  │
│ off  Doanh nghiệp · Thí điểm        │                                  │
│                                      │ [Cát Hải] [Bạch Long Vĩ] [...]  │
│ [Dòng trạng thái lớp nếu cần]         │ [Chú giải lớp bật]  Attribution│
└──────────────────────────────────────┴──────────────────────────────────┘
```

## Desktop · Đã chọn một vùng

```text
┌─ Thanh tiêu đề và ô tìm như toàn cảnh ──────────────────────────────────┐
│ [Lớp] [Chi tiết · vùng đã chọn]       │       vùng có viền chọn          │
│ Phường ...                        ×  │         các điểm đang lọc       │
│ Dân số: … người · mốc …              │                                 │
│ Mật độ: … người/km² / Chưa tính được │                                 │
│ POI trong mẫu: … · Doanh nghiệp: …   │ Chú giải không đổi ngưỡng vì zoom │
│ Nguồn vùng | Nguồn dân số            │                                 │
└──────────────────────────────────────┴─────────────────────────────────┘
```

Số liệu đặt dấu “…” để minh họa vị trí, không phải số thật. Nếu tìm hoặc chọn doanh nghiệp, panel thay nội dung bằng tên, địa chỉ, loại vị trí, nguồn địa chỉ và nguồn tọa độ.

## Mobile · Toàn cảnh và mở lớp

```text
┌─────────────────────┐        ┌─────────────────────┐
│ Market Research HP  │        │  [ Tìm địa danh ]   │
│ [ Tìm địa danh ]    │        │       MAP     [+][-]│
│                     │        │      Attribution    │
│   MAP      [+] [−]  │        ├──── Lớp dữ liệu ── ×┤
│            [Home]   │        │ on   Địa giới       │
│                     │        │ on   Xã/phường      │
│ [chú giải]          │        │ off  Đường · Mẫu    │
│ Attribution         │        │ off  POI · Mẫu      │
│ [Lớp] [Nguồn]       │        │ off  Dân số         │
└─────────────────────┘        │ off  DN · Mẫu       │
                               └─────────────────────┘
```

## Mobile · Đã chọn điểm hoặc vùng

```text
┌─────────────────────┐
│ [ Tìm địa danh ]    │
│       MAP      [+]  │
│   vùng/điểm   [−]  │
│       Attribution   │
├─── Chi tiết ───── ×─┤
│ Tên đối tượng       │
│ Loại · trạng thái   │
│ Dữ liệu / địa chỉ   │
│ Mốc và [Nguồn]      │
└─────────────────────┘
```

Bottom sheet không đòi hỏi kéo để sử dụng: có nút đóng/mở, chiều cao tối đa theo viewport, phần nội dung cuộn độc lập và focus đúng. Trên desktop, xem lại vị trí chú giải khi bảng trái mở chi tiết.
