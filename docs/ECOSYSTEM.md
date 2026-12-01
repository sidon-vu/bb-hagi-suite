# ECOSYSTEM — tính năng mới thuộc plugin nào

Dùng file này khi HaGi nói "muốn làm tính năng X": tra bảng nhóm → biết plugin, vùng màn hình, cách làm.
Mẫu lấy từ `paseo-hagi/docs/ECOSYSTEM.md`. Vùng màn hình: [plugin-surfaces.md](../../../control/rules/plugin-surfaces.md) (trong bb-workbench).

## Hiện trạng (2026-12-01)
- 6 plugin trong `plugins/`: `hagi-chat`, `hagi-shell`, `hagi-work`, `hagi-code`, `hagi-ops`, `hagi-bots`. Có code thật: `hagi-bots` (17 module), `hagi-shell` (5 module, trước là `hagi-appearance`). Còn lại là sườn rỗng, build pass.
- Đã cài trên BB (đang tắt): `hagi-bots@0.0.1`, `hagi-appearance@0.1.0` (id cũ, sẽ thay bằng `hagi-shell`), `bots-sidebar@1.1.0` (bản cũ, sẽ bỏ).

## Bản đồ nhóm (HaGi chốt 2026-12-01)
Gộp 11 → **6 plugin đang dùng + 2 để dành**. Mỗi nhóm bao một vùng màn hình hoặc một mảng việc, phủ đủ 15 danh mục của chợ BB.

| Nhóm | Plugin | Gồm (cũ) | Phủ danh mục chợ BB | Vùng màn hình chính |
|---|---|---|---|---|
| Trò chuyện | `hagi-chat` | chat-reading + rich-render + composer | Thread Content | message-*, code-fence, thread-rail, composer-*, mention |
| Khung app | `hagi-shell` | thread-nav + appearance | Thread Management, Themes & Appearance | sidebar-*, thread-list, thread-header-*, app-overlay |
| Việc & agent | `hagi-work` | tasks-memory + agent-insight (trừ token) | Tasks & Workflows, Memory & Context | nav-panel, thread-panel, agent-tools, thread-events |
| Code & file | `hagi-code` | code-review + files | Code & Reviews, File Viewers & Editors | thread-panel, file-opener, code-renderers, browser-toolbar |
| Bot | `hagi-bots` | giữ nguyên | (riêng) | nav-panel, mention, agent-tools |
| Vận hành | `hagi-ops` | giữ + phần máy/devbox | Environments & Cloud, Command Line, Notifications, Utilities, Security | sidebar-footer, cli, background, host-workers |
| Tài khoản & model | `hagi-ledger` | mới, để dành | Agents & Providers, Token Usage & Limits | provider-picker, sidebar-footer, composer-banners |
| Thiết kế | `hagi-design` | mới, để dành | (riêng) | nav-panel, code-fence |

"Để dành" = **chưa tạo thư mục** cho tới khi có tính năng thật đầu tiên (luật của paseo-hagi: không dựng sườn rỗng).
Danh mục chợ không nhận: Plugin Development (dùng công cụ có sẵn của BB).

### Quyết định đã chốt
- 9 sườn rỗng cũ đã gộp (chưa cài ở đâu, không mất setting). Danh mục tham khảo gộp theo, xem `catalog/README.md`.
- `hagi-appearance` → `hagi-shell`: **id đổi**, setting cũ không mang sang. Theme `hagi-amber` giữ nguyên id.
- `hagi-bots` giữ nguyên: có code, đã cài, vòng đời riêng.
- **Ledger làm như `hg-ledger` của paseo-hagi** (`D:\DEV\paseo_workbench\paseo-hagi\plugins\hg-ledger\SPEC.md`): nhiều tài khoản cho một provider, credential cô lập theo từng home, đổi tài khoản mà giữ context, chọn tài khoản còn hạn mức cho agent mới, theo dõi token/hạn mức, gateway model. Trước khi làm: đối chiếu vùng `provider-picker`, `provider-bridges`, `ai-services` của BB (đều là thử nghiệm) và phần quản lý provider có sẵn của BB, rồi viết SPEC riêng cho BB.

## Luật tách một plugin mới
Chỉ tách khi có **ít nhất một** lý do:
- Thư viện nặng riêng (vd trình vẽ canvas, PDF).
- Vòng đời khác (cập nhật thường xuyên hơn hẳn, hoặc thử nghiệm).
- Người dùng muốn cài riêng.
- Ranh giới bảo mật khác (giữ khoá/tài khoản).
- Phần chạy trên máy con (host-workers) mà nhóm kia không cần.

Không tách vì: muốn thêm một mục sidebar, thấy "khác nhóm", hay "để sau dễ mở rộng".

## Gộp plugin chính thức (HaGi chốt 2026-12-01)
Lấy tính năng của plugin BB (chính thức hoặc chợ) vào `hagi-*`, **tắt bản gốc**, tự sửa layout/giao diện/thêm tính năng; bản gốc có cập nhật thì bổ sung sang. Như paseo gộp better-paseo + playbooks.
1. **Kiểm trước** (ghi kết quả vào `catalog/<plugin>.md`):
   - Mã nguồn + giấy phép. Plugin `builtin:` của BB **không có repo công khai, không có giấy phép** (kiểm 2026-12-01: tasks, workflows, automations) → chỉ viết lại theo hành vi, không chép code.
   - Có dùng hàm nội bộ BB mà plugin ngoài không gọi được không.
   - Cái gì dựa vào nó (lệnh `bb <x>`, skill, plugin khác) và dữ liệu cũ có mang sang được không.
   - Viết lại theo hành vi = ghi ra SPEC từ những gì quan sát được, rồi tự code theo SPEC; không mở code đã minify để chép. Nguồn: mô tả + ảnh trong chợ (`bb plugin search --json "<id>"`), `bb <lệnh> --help` từng lệnh con, skill cho agent (vd `bb-global-skills:tasks`), dữ liệu thật (`--json`), dùng thử trên giao diện (`bb tasks seed-demo`), RPC (`bb plugin rpc list <id>`; `tasks` không liệt kê nhưng gọi được qua `bb.sdk.plugins.callRpc`, vd listAllTasks, createTask, updateTask — xem plugin chợ tasks-kanban). Hành vi ngầm (sắp xếp, xử lý lỗi) phải dùng thử mới thấy.
2. **Ghi mốc nguồn**: id + phiên bản + ngày `updatedAt` của bản gốc vào cột "Lấy từ" trong [TRACKING.md](TRACKING.md) (và `PROVENANCE.md` nếu chép code).
3. **Làm** theo 5 bước dưới, id `hagi-*` (id gốc bị BB giữ chỗ).
4. **Tắt bản gốc** (`bb plugin disable <id>`) chỉ khi bản của mình đủ phần HaGi đang dùng; kiểm lại những thứ ở bước 1 vẫn chạy.
5. **Theo cập nhật**: `bb plugin search --json "<id>"` so `updatedAt` với mốc đã ghi; có mới → đọc thay đổi, bổ sung, cập nhật mốc.

## Tính năng mới đi qua 5 bước
1. **Xếp nhóm** theo bảng trên. Phân vân → hỏi HaGi, ghi quyết định vào `catalog/<plugin>.md`.
2. **Chọn vùng màn hình** trong `plugin-surfaces.md`. Ưu tiên vùng không thử nghiệm.
3. **Tìm tham khảo**: `catalog/<plugin>.md` (plugin chợ BB) và `bb-workbench/research/README.md` (paseo, t3code…). Clone ra ngoài repo, chỉ đọc.
4. **Kiểm giấy phép**: MIT/Apache/BSD → được chép, ghi `PROVENANCE.md`. Không có/khác → chỉ viết lại theo ý tưởng.
5. **Làm**: module trong `features/`, công tắc mặc định tắt, `npx tsc --noEmit -p .` + `bb plugin build .`, ghi `catalog/<plugin>.md`.

## Plugin nói chuyện với nhau thế nào
- **RPC công khai**: plugin A khai báo hàm, plugin B gọi. Xem hàm đang có: `bb plugin rpc list [plugin-id]`, `bb plugin rpc inspect <id> <method>`; thử gọi: `bb plugin rpc call <id> <method>`.
- **Qua dữ liệu của BB** (thread, metadata thread, task) thay vì gọi thẳng nhau, khi được.
- Không đọc thư mục storage của plugin khác.
- Tên RPC đã phát hành không đổi (luật workbench).

## Ngôn ngữ và giao diện
- Ngôn ngữ, công cụ: khoá cứng ở `control/rules/plugin-dev.md` (TypeScript + React + npm + zod).
- Vẽ màn: [DESIGN.md](DESIGN.md).

## Phân phối
`marketplace.json` ở gốc (kiểm khớp schema chính thức 2026-12-01): 6 plugin, nguồn `ref: main`. Khi có tag `<id>/v<semver>` thì đổi sang `range` + `tagPrefix: "<id>/"`. Thêm chợ: `bb marketplace add git:github.com/sidon-vu/bb-hagi-suite@main` (cần push trước).
