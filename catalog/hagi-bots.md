# hagi-bots — Trang Bots

Trang riêng kiểu Traces: bên ngoài chỉ một mục điều hướng "Bots", bấm vào mở màn hình có cột danh sách bot + hội thoại của từng bot. Bản đầu chỉ là vỏ UI với dữ liệu giả — chưa nối trạng thái thật.

## Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
| Trang Bots (navPanel + cột trái riêng + dữ liệu giả + tạo/sửa giả) | `botsPanel` | đang làm | ý tưởng Bots Sidebar + bố cục Agent Traces | `app.slots.navPanel` + `experimental_sidebar`/`experimental_usePageTitle`/`experimental_useBadge`. Công tắc chỉ điều khiển nội dung trang — mục "Bots" trong điều hướng vẫn hiện (đăng ký tĩnh). Store trong bộ nhớ: `features/mock-store.ts` |
| Bộ nhớ kiểu Hermes/OpenClaw (mock): SOUL + MEMORY + PLAYBOOK + USER.md dùng chung + episodes + guidance read-only | (trong `botsPanel`) | đang làm | Hermes Agent, OpenClaw | Tab Instructions của trang chi tiết bot hiển thị đủ bộ nhớ; USER.md sửa ở thẻ riêng trang tổng. Guidance là text tĩnh, read-only. Bản thật sẽ cần: bảng episodes + job "dreaming" gộp vào MEMORY + tool để bot tự ghi playbook |

## Quyết định đã chốt (ghi lại để buổi làm sau không phải phân tích lại)

Cập nhật 2026-11-20.

- 2026-12-01 — Song ngữ vi/en (cài đặt `language`, mặc định `vi`): giao diện qua `features/use-t.ts`, lỗi RPC, đầu ra CLI. **Chưa dịch** chữ agent đọc (`runtime.ts`, khung tin `frame()` trong `cli.ts`, `mention.ts`) vì đổi sẽ đổi hành vi bot đang chạy; dữ liệu giả `mock-store.ts` giữ tiếng Việt.

### Phong cách & theo dõi

- Phong cách "đội bot roster": card nhân sự, avatar SVG có mặt đổi theo trạng thái (đang làm/chờ input/nghỉ), chip màu, card nổi khi hover. Avatar waiting có vòng vàng.
- Trạng thái bot suy ra từ thread: chờ > đang làm > nghỉ (giống luật bản gốc). Mỗi bot có `lastActivity`, `createdAt`, `turns`.
- Badge điều hướng = số thread đang CHỜ input (tone warning), không phải đếm bot.
- Trang tổng: dải tổng quan (bot/hội thoại/đang làm/chờ) + "Hoạt động gần đây" gom episodes mọi bot; tab Instructions có thanh độ đầy MEMORY.md /3000 (vàng khi >80%).
- Chuyển động: `motion` (deps) cho card/feed/dialog/tab entrance; CSS keyframes cho avatar sống — chớp mắt, gật khi làm, nảy khi chờ, thở khi nghỉ; tôn trọng prefers-reduced-motion. Avatar "sống" nâng cao thì cân nhắc Rive (cần asset .riv riêng).
- Thẻ báo chờ duyệt (`attention-dock` + `experimental_appOverlay`, công tắc `attentionDock`): thẻ nổi góc phải-dưới toàn app — avatar + tên bot + thread đang chờ; mock bấm mở trang chi tiết bot, backend thật sẽ `toThread(threadId)` tới chỗ duyệt. Cần `botsPanel` bật.
- Backend thật bước 1 (công tắc `botsBackend`, mặc định tắt): `features/hagi-contract.ts` + `features/bot-store.ts` — SQLite riêng `bb.storage.database()` (bảng `hbot_bots`/`hbot_threads`/`hbot_state`/`hbot_episodes`, KHÔNG đụng DB bots-sidebar) + RPC `hb_*` (`bb.rpc.register` — list/get/create/update/delete bot, bind/unbind thread, USER.md chung, episodes). Realtime `hagi-bots-changed`. CAS qua `expectedUpdatedAt`. Vẫn chưa hook/claim thread nên an toàn chạy cùng bots-sidebar.
- Backend thật bước 2 — import (`features/import-legacy.ts` + `import-dialog.tsx`, RPC `hb_import_preview`/`hb_import_apply`): ATTACH `data.db` của bots-sidebar vào connection của mình, CHỈ SELECT — không mở handle ghi vào DB người ta. Preview liệt kê từng bot (tên/role/thread/độ dài SOUL+MEM/issues/đã-có) trước khi ghi. Apply: giữ nguyên bot id + order + updatedAt (không overwrite bot đã có → skip + báo), copy thread bindings, map shape cũ→round/square/hex (round/squircle→square, hexagon→hex, còn lại→round), cắt SOUL>4096/MEMORY>16384 kèm cảnh báo. Phần chưa có chỗ (settings.json, AGENTS.md đã retire, sections, project owners, threadOrder, launchPreset, hostId, mainThreadId...) giữ nguyên trong `hbot_state` keys `legacy:<botId>`/`legacy:sections`/`legacy:project-owners` — không mất dữ liệu, map dần khi port tính năng. Bot JSON hỏng → skip + báo tên, không crash cả đợt.
- Backend thật bước 3 — UI nối dữ liệu thật (`features/live-store.ts` + `useDataBots`): botsBackend bật → `useRpc` `hb_bots_list`/`hb_episodes_list` + `experimental_useSidebarThreads` map binding → thread thật (title/status); tắt → mock. Trạng thái thread: `hasPendingInteraction` → waiting (chờ duyệt), status≠idle → working. Refetch qua realtime `hagi-bots-changed`. Click thread (nav/detail/dock/toast) → `navigate.toThread(id)` thật. Sửa bot → `hb_bot_update` CAS (updatedAt trên MockBot), tạo → `hb_bot_create`, USER.md → `hb_user_md_set`. `hb_bots_list` trả kèm `projects` resolve từ `legacy:<botId>.linkedProjectIds` + `legacy:project-owners` + `bb.sdk.projects.list`.
- Thông báo hệ điều hành (công tắc `osNotify`): Web Notification API bắn toast OS khi có thread chờ — hiện cả khi cửa sổ BB thu nhỏ, miễn tab/cửa sổ còn sống (đóng hẳn thì không, lúc đó cần push/companion ngoài). Icon toast = avatar bot render PNG qua canvas (màu + shape + mặt theo trạng thái + viền vàng khi chờ), fallback icon mặc định nếu rasterize lỗi. onclick → focus BB + tới chỗ duyệt. Xin quyền lần đầu; dedupe theo thread id, báo lại nếu thread hết chờ rồi chờ lại. BB cũng có notification native (`notifications.open`, `skipFocusedThreadNotifications`) — kiểm tra trước khi trùng lặp.
- Backend thật bước 4a — runtime (công tắc `botsRuntime`, mặc định tắt, cần `botsBackend`): `features/runtime.ts`. `bb.agents.configure` inject SOUL+MEMORY+PLAYBOOK+USER.md (trần 4096, cắt có dấu) cho thread thuộc bot hoặc con/fork của thread thuộc bot; tool `hbot_read_state` (identity/memory/playbook/user + sha256) và `hbot_update_state` (memory append/overwrite CAS sha256, playbook overwrite, episode add); `thread.created` → thread con/fork kế thừa bot. Viết lại theo ý tưởng, không chép mã tobi. Hàng bot hỏng → `store.get` null, không ném → không lặp lỗi "agent configure failed". CHƯA làm: claim thread mới theo project (cố ý bỏ — đó là chỗ đụng bots-sidebar), mention `@bot`, CLI `bb hagi-bots`, cron auto-complete, dreaming. Còn lại là bước 4b/4c.
- Cutover (làm tay, đảo ngược được): 1) `bb plugin disable bots-sidebar` 2) `bb plugin config hagi-bots set botsRuntime true` 3) mở thread của 1 bot → hỏi bot "đọc memory của bạn" để xác nhận tool chạy. Lỗi → `set botsRuntime false` + `bb plugin enable bots-sidebar` (dữ liệu cũ nguyên vẹn). KHÔNG bật `botsRuntime` khi bots-sidebar còn chạy: 91 thread đã import sẽ nhận 2 bộ instructions/tool.

### Hướng UI

- Trang riêng kiểu Traces: bên ngoài chỉ 1 mục "Bots" trong điều hướng (`app.slots.navPanel`), bấm vào mở trang có `experimental_sidebar` cột trái riêng. KHÔNG thay sidebar thread gốc của BB.
- Chạy được song song `bots-sidebar`: bản vỏ không đăng ký tool/CLI/hook/DB/RPC nên không đụng gì.
- Công tắc `botsPanel` chỉ điều khiển nội dung trang; mục điều hướng vẫn hiện vì navPanel đăng ký tĩnh.

### Kiến trúc instructions (tab Instructions)

Inject vào agent = guidance cố định + phần động. Trong bots-sidebar gốc: `BOT_GUIDANCE` tại `lib/bot-instructions.ts:6-11` (4 đoạn: nhắn bot qua `bb bots`, quy ước state tools, luật ownership, MEMORY ≤3000 + xử lý tràn), dùng ở `server.ts:256` (agents.configure) và `server.ts:426` (prompt preview "Tool guidance"). Phần động `botInstructions()` (bot-instructions.ts:20-25) = header + project + SOUL + MEMORY, ngân sách 4096.

- Guidance: text TĨNH trong code, read-only — không phải dữ liệu bot, không sửa được. Hiển thị dạng gấp để người dùng thấy đủ bức tranh.
- SOUL.md + MEMORY.md: giữ nguyên khái niệm gốc (MEMORY ≤3000, bot ghi qua tool CAS).
- PLAYBOOK.md: THAY cho tự-tạo-skills kiểu Hermes (BB chưa có API bot-viết-skill động). Bot tự ghi kinh nghiệm/quy trình sau correction; inject như memory.
- USER.md: 1 bản DÙNG CHUNG mọi bot (cùng một người dùng BB — như USER.md của Hermes/OpenClaw). Sửa ở trang danh sách.
- Episodes: ghi 1-2 dòng sau mỗi thread xong việc (tương đương `memory/YYYY-MM-DD.md` của OpenClaw).
- Dreaming-lite: job nền định kỳ (reuse cron pattern) gom episodes mới + MEMORY → cô đọng ghi lại MEMORY qua CAS; giữ revision để rollback; loại nội dung nguồn không tin cậy (như OpenClaw dreaming).

### Migrate từ bots-sidebar

- Chuyển KHÔNG mất dữ liệu: `bb plugin disable` giữ nguyên SQLite + exports của plugin cũ trên đĩa; chỉ `remove` mới xoá. Quay lại được bất cứ lúc nào.
- Dữ liệu nguồn (trên host server): `plugins/bots-sidebar/data.db` (authority) + `plugins/bots-sidebar/data/state/<botId>/` (exports: `bot.json` v3 + `SOUL.md`/`AGENTS.md`/`MEMORY.md`/`settings.json`).
- Cách: nút "Nhập từ Bots Sidebar" do NGƯỜI DÙNG bấm (không tự đọc state riêng plugin khác). Đọc read-only → preview (N bot, M thread binding) → ghi. Giữ nguyên bot id để liền mạch.
- Thứ tự vận hành: import → kiểm tra → disable bots-sidebar → dùng hagi-bots. Chỉ đọc nguồn nên rollback an toàn.
- Importer validate TỪNG bot, báo lỗi không crash — plugin cũ đang có hàng `soul >4096` làm hỏng `bb.agents.configure`.
- Không migrate: `bot_starts` (token tạm), KV legacy (đã migrate xong), trạng thái runtime.

### Khi nối backend thật (cần làm)

- Bảng `bot_episodes` trong plugin SQLite (SQLite đã có sẵn).
- Job nền dreaming-lite + tool để bot tự ghi playbook/episodes.
- PHẢI đổi tên mọi thứ đụng `bots-sidebar` khi fork thật: CLI `bb bots` → tên khác, `bot_read_state`/`bot_update_state`, mention id `bots`, slot ids, realtime channels, prefix `bots:` (draftKey + localStorage).
- Fork sẽ gây đụng nếu bật đôi: routing claim thread ở 2 DB, 2 cron — giữ nguyên tắc không bật cùng lúc.
- Giấy phép: repo gốc tobi KHÔNG có LICENSE → chỉ viết lại theo ý tưởng, phát hành công khai phải xin phép; giữ ghi công avatar bloub (MIT) nếu dùng.
- Báo cáo khảo sát đầy đủ của đợt phân tích đầu nằm trong BB thread-storage của thread fork (file `hagi-bots-fork-report.md`), không commit vì là path riêng của máy.

## Plugin tham khảo

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|
| Bots Sidebar | tobi (checkout: sidon-vu/bb-bots-sidebar) | [repo](https://github.com/tobi/bb-bots-sidebar) | Quản lý bot trong sidebar: gán bot cho thread, SOUL/MEMORY, project ownership | không có LICENSE (đã kiểm 2026) | ứng viên | Chỉ lấy ý tưởng, viết lại — phát hành công khai cần xin phép tác giả. Giữ ghi công avatar bloub (MIT) nếu dùng avatar của họ |
| Agent Traces | getbb (first-party) | plugin cài sẵn trong BB | Trang traces với cột trái riêng | n/a | đã chọn (làm mẫu bố cục) | Mẫu `navPanel + experimental_sidebar` |

- Bước 4b (cần Runtime bots): danh sách bot dạng lưới 3 cột cuộn được; nút « ＋ Hội thoại mới » mở popup (`features/new-conversation-dialog.tsx`) — nhập tin đầu, chọn project/provider/model, thread chỉ tạo khi bấm Gửi (RPC `hb_conversation_create`, không còn câu chào tự động); gõ `@` gợi ý bot (`features/mention.ts`, chỉ metadata); CLI `bb hagi-bots list|message` (`features/cli.ts`) gửi tin bất đồng bộ kèm khung « tin từ bot ».
