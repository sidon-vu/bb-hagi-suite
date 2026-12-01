# DESIGN — vẽ màn cho plugin hagi

Một mục tiêu: plugin nhìn như **một phần của BB**, tự đổi theo theme sáng/tối, chạy được trên điện thoại.

## 4 luật
1. **Màu, chữ, bo góc chỉ lấy từ biến CSS của BB** (`var(--tên)`). Bảng token: `bb-workbench/design/README.md`. Không viết `#hex`, `rgb()`.
   Màu phụ (nhãn, biểu đồ, màu theo tên dự án), thẻ, chuyển động: lấy từ `kit/tokens.css` (biến `--hagi-*`) và `kit/tokens.ts` (`hue()`, `hueFor()`). Hai file này **sinh tự động** từ `bb-workbench/design/` (`node scripts/kit.mjs build <kit> --install`), không sửa tay.
2. **Dùng lại component trước khi tự vẽ**, theo thứ tự:
   - host-components của BB (chat, ô nhập, markdown, diff, icon) — xem `plugin-surfaces.md` mục E;
   - component trong `components/ui/` của repo plugin (đã dùng token);
   - cuối cùng mới tự viết, và chỉ bằng `var(--token)`.
3. **Chữ HaGi thấy: tiếng Việt.** Chữ gửi cho model: tiếng Anh.
4. **Không thêm thư viện UI** (không MUI, Chakra…). Chỉ React + cái BB đưa.

## Bố cục theo vùng
| Vùng | Quy tắc |
|---|---|
| nav-panel (trang riêng) | Một màn, có tiêu đề; danh sách dài thì cuộn trong vùng, không cuộn cả trang |
| thread-panel (tab phải) | Hẹp ~320–420px: một cột, chữ `--text-sm` |
| sidebar, footer, badge | Rất nhỏ: icon + số, chi tiết để trong popup |
| trong chat | Không chiếm quá một màn; dài thì có nút mở rộng |

## Kiểm trước khi báo xong
- Xem ở **theme sáng** và **theme tối**.
- Xem ở **khổ điện thoại** (thu cửa sổ hẹp): không cuộn ngang, nút không bị che.
- Plugin tắt hoặc lỗi → BB vẫn chạy bình thường.
- Chụp màn hình gửi HaGi xem, không chỉ báo "build pass".
