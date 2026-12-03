# hagi-chat — Trò chuyện

Đọc, hiển thị và soạn trong cuộc trò chuyện: tìm kiếm, minimap, sơ đồ/biểu đồ trong câu trả lời, ô nhập tin, gợi ý prompt.

Gộp ngày 2026-12-01 từ: `hagi-chat-reading`, `hagi-rich-render`, `hagi-composer`. Mỗi phần dưới giữ nguyên bảng của catalog cũ.

## Nút đũa phép (prompt-wand)

Nút trong ô nhập: bấm để viết lại chữ trong ô bằng `hagi-ledger` (`ledger_optimize_prompt`). Không gửi, chỉ thay chữ.

Trạng thái: `đang làm` (build pass, chưa thử trên BB).

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
| Nút đũa phép | `promptOptimizer` (ở hagi-ledger) | đang làm | — | `app.composer.customize` → `actions`; code ở `features/prompt-wand/` |
| Ô chọn kiểu viết lại | `optimizerStyle` (ở hagi-ledger) | đang làm | — | 2 kiểu cạnh nút (Chuyên gia, Tham vọng); chọn xong gọi `ledger_set_optimizer_style` để nhớ |

Quyết định đã chốt:
- 2026-12-03: nút chỉ thay chữ trong ô, không gửi. Ghi bằng `replace`, giữ file đính kèm.
- 2026-12-03: ô chọn kiểu đặt cạnh nút đũa, có đúng 2 kiểu: "Chuyên gia" (skill `be-ambitious`) và "Tham vọng" (skill `be-delusional`). Nội dung hai kiểu nằm ở hagi-ledger. Đổi kiểu thì lưu vào hagi-ledger; lần mở sau dùng kiểu đã lưu.
- 2026-12-03: mỗi lần bấm đũa gửi kèm `style` trong `ledger_optimize_prompt`. Không gửi thì hagi-ledger dùng kiểu đã lưu.
- 2026-12-03: công tắc nằm ở hagi-ledger, hagi-chat không có công tắc riêng. Nút ẩn khi `ledger_status` trả `enabled: false` hoặc chưa cài hagi-ledger.
- 2026-12-03: ô có @-mention thì nút tắt, vì viết lại sẽ làm mất mention.
- 2026-12-03: nếu người dùng sửa chữ trong lúc chờ thì không ghi đè, báo lại.
- Nút chỉ hiện khi composer mở rộng, vì SDK không hiện `actions` ở layout thu gọn.

Đã kiểm (2026-12-03): `bb plugin build` pass cho hagi-chat; `tsc` chỉ còn 2 lỗi SDK có sẵn (`better-sqlite3`, `hono`). Chưa kiểm: nút và ô chọn trên BB thật; chọn kiểu có còn sau khi tải lại trang không; bật/tắt công tắc có ẩn/hiện nút ngay không (query `ledger_status` có tải lại khi đổi cài đặt không). Phải cập nhật hagi-chat và hagi-ledger cùng lúc: `ledger_status` trả thêm `style`, schema kiểm chặt (strict), lệch phiên bản sẽ làm lỗi.

## Phần cũ: hagi-chat-reading

Đọc và tìm trong cuộc trò chuyện: tìm kiếm, mốc giờ, minimap, ghim lượt hỏi, tooltip link.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (37, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Message Timestamps | bighitbiker3 | [repo](https://github.com/bighitbiker3/bb-plugin-message-timestamps) | 269 | Shows the time you sent each message next to your bubbles in BB chat windows. | chưa kiểm tra | ứng viên |  |
| Plugin Finder | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/at-plugin) | 69 | Find the plugin for your task without leaving the thread. Type # or @ and a key… | chưa kiểm tra | ứng viên |  |
| Unslop | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-unslop) | 67 | Agent-invoked filter — the agent can strip overused AI patterns like hedging, f… | chưa kiểm tra | ứng viên |  |
| Read Aloud | csells | [repo](https://github.com/csells/bb-plugins/tree/HEAD/plugins/read-aloud) | 57 | Listen to any assistant message while you keep working, with speech that starts… | chưa kiểm tra | ứng viên |  |
| Threadline | frankieshakes | [repo](https://github.com/frankieshakes/bb-plugin-threadline) | 55 | Jump to any point in a long conversation from a minimap of your own prompts. A … | chưa kiểm tra | ứng viên |  |
| Chat Search | yusuf8834 | [repo](https://github.com/yusuf8834/bb-chat-search) | 49 | Find any word in the chat you are reading and see every occurrence highlighted … | chưa kiểm tra | ứng viên |  |
| Message Date & Time | meanwhile17 | [repo](https://github.com/meanwhile17/bb-plugin-message-date-time) | 47 | Puts the date and time above every message in a thread, yours and the agent's. … | chưa kiểm tra | ứng viên |  |
| Mane Control | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-mane-control) | 40 | Switch Ponytail between Off, Lite, Full, and Ultra in one click, so how hard th… | chưa kiểm tra | ứng viên |  |
| Auto Answer | VladPolet | [repo](https://github.com/VladPolet/bb-plugin-auto-answer) | 36 | Answers an agent's question with one click per question instead of two. A count… | chưa kiểm tra | ứng viên |  |
| Emoji React | patleeman | [repo](https://github.com/patleeman/bb-plugins/tree/HEAD/packages/bb-plugin-emoji-react) | 35 | Answer an agent with one click: pick an emoji reaction and it drafts your reply… | chưa kiểm tra | ứng viên |  |
| Clickable Local Link | meanwhile17 | [repo](https://github.com/meanwhile17/bb-plugin-clickable-local-link) | 22 | Opens a local document from a chat link in its Mac app, and a folder link in Fi… | chưa kiểm tra | ứng viên |  |
| Close Tab | fzrx-ego | [repo](https://github.com/fzrx-ego/bb-plugin-close-tab) | 22 | Keep the preview down to the files you still need, and close each tab like in a… | chưa kiểm tra | ứng viên |  |
| Chat Find | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-chat-find) | 18 | Press Ctrl+F (Cmd+F on Mac) in any bb chat to find words in the conversation, w… | chưa kiểm tra | ứng viên |  |
| Prompt Log | pablooliva | [repo](https://github.com/pablooliva/bb-ide-session-prompts/tree/HEAD/bb-plugin-prompt-log) | 18 | Lists every prompt you sent in a thread in a Prompts side-panel tab, newest fir… | chưa kiểm tra | ứng viên |  |
| Notify Feed | Sargares22 | [repo](https://github.com/Sargares22/bb-plugin-notify-feed) | 17 | Keep your conversation from drowning in child-thread reports when a thread dele… | chưa kiểm tra | ứng viên |  |
| Forage | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/forage) | 16 | Put web research in every agent's hands and keep what it found in a per-thread … | chưa kiểm tra | ứng viên |  |
| BB Thread Reference | MacHatter1 | [repo](https://github.com/MacHatter1/bb-thread-reference) | 15 | Bring a BB thread's current context into another conversation without copying i… | chưa kiểm tra | ứng viên |  |
| Vim | jad | [repo](https://github.com/jad/bb-plugin-vim) | 13 | Write BB prompts with Vim motions, modes, selections, and operators while BB ke… | chưa kiểm tra | ứng viên |  |
| Noisegate | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-noisegate) | 11 | Agent-invoked noise suppression — the agent can check short acknowledgements an… | chưa kiểm tra | ứng viên |  |
| Reveal In Finder | kartollikaa | [repo](https://github.com/kartollikaa/bb-plugins/tree/HEAD/plugins/reveal-in-finder) | 10 | Open the files an agent builds or exports with one click, instead of copying a … | chưa kiểm tra | ứng viên |  |
| Следующий шаг | rutracker152 | [repo](https://github.com/rutracker152/bb-plugin-next-step) | 8 | Turn a finished Codex answer into an editable next request. Accept one suggesti… | chưa kiểm tra | ứng viên |  |
| Pokemon Catcher | melindastanbery | [repo](https://github.com/melindastanbery/bb-pokemon-collection) | 5 | Turn shipped engineering work into Pokémon catches, evolutions, and a collectio… | chưa kiểm tra | ứng viên |  |
| Learning Exercises | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/learning-exercises) | 4 | Get a short exercise on the code your agents just wrote, so you keep understand… | chưa kiểm tra | ứng viên |  |
| Pinned Turns | nfour | [repo](https://github.com/nfour/bb-plugins/tree/HEAD/bb-plugin-pinned-turns) | 4 | Keep the question you are reading under and the agent's last answer in view whi… | chưa kiểm tra | ứng viên |  |
| Unified Inbox | robertsinke | [repo](https://github.com/robertsinke/bb-plugin-unified-inbox) | 4 | Read Gmail, WhatsApp, Messages, and LinkedIn in one list beside the thread. Rep… | chưa kiểm tra | ứng viên |  |
| System Messages Tab | FlowGoCrazy | [repo](https://github.com/FlowGoCrazy/bb-plugin-system-messages-tab) | 3 | Keeps "Your messages" in the thread outline to what you typed, moving BB notice… | chưa kiểm tra | ứng viên |  |
| Focus mode | Ayushlm10 | [repo](https://github.com/Ayushlm10/bb-plugin-focus-mode) | 2 | Read a conversation as plain text, with tool calls, file edits, and every panel… | chưa kiểm tra | ứng viên |  |
| Guest View | nfour | [repo](https://github.com/nfour/bb-plugins/tree/HEAD/bb-plugin-guest-view) | 2 | Share one thread with someone who has no BB account: they follow it live in a b… | chưa kiểm tra | ứng viên |  |
| Minimap | nfour | [repo](https://github.com/nfour/bb-plugins/tree/HEAD/bb-plugin-minimap) | 2 | A scrollbar you can read: a strip along the right edge of each thread, drawn li… | chưa kiểm tra | ứng viên |  |
| Try It | AlexKashin29 | [repo](https://github.com/AlexKashin29/bb-plugins/tree/HEAD/bb-plugin-try-it) | 2 | Test what your agent built from your phone, and send your verdict back with one… | chưa kiểm tra | ứng viên |  |
| bb Dashboards | ahsan7162 | [repo](https://github.com/ahsan7162/bb-plugin-dashboards) | 1 | Dashboards built by prompting an agent that open in their own side-panel tab, s… | chưa kiểm tra | ứng viên |  |
| Side Chat Links | robdodson | [repo](https://github.com/robdodson/bb-plugin-side-chat-links) | 1 | Reopen a side chat from the message you started it on, instead of hunting for i… | chưa kiểm tra | ứng viên |  |
| Sticky Prompt | ahkohd | [repo](https://github.com/ahkohd/bb-plugin-sticky-prompt) | 1 | Keeps your message pinned at the top of the chat, so you always know which ques… | chưa kiểm tra | ứng viên |  |
| Xberg | vidurb | [repo](https://github.com/vidurb/bb-plugin-xberg) | 1 | Lets agents read the PDFs, Word files, spreadsheets, slides and images in your … | chưa kiểm tra | ứng viên |  |
| Keep Last Blocks Open | zom-2018 | [repo](https://github.com/zom-2018/bb-plugin-keep-last-blocks-open) |  | Keeps the newest work blocks open while the agent works, so the output stays in… | chưa kiểm tra | ứng viên |  |
| Link Tooltips | SergeyZh | [repo](https://github.com/SergeyZh/bb-plugin-link-tooltips) |  | See the full web address or file path before opening a link in BB. Hover links … | chưa kiểm tra | ứng viên |  |
| Pi Command Sync | Diffuzmetall | [repo](https://github.com/Diffuzmetall/bb-plugin-pi-command-sync) |  | Run Pi's own slash commands inside a BB thread instead of paying a model turn f… | chưa kiểm tra | ứng viên |  |

## Phần cũ: hagi-rich-render

Biến câu trả lời của agent thành sơ đồ, công thức, biểu đồ, bảng, giao diện.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (16, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Generative UI | ComicBit | [repo](https://github.com/ComicBit/bb-plugin-genui) | 1000 | Turns agent replies into charts, diagrams, maps, plans and forms you can use, r… | chưa kiểm tra | ứng viên |  |
| Image Preview | Dwite | [repo](https://github.com/Dwite/bb-plugin-image-preview) | 246 | Adds responsive image grids and a click-to-expand gallery to BB chat messages. | chưa kiểm tra | ứng viên |  |
| Agentic Mermaid | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-agentic-mermaid) | 238 | Draws Mermaid diagrams in chat with outlined boxes, routed edges, and your them… | chưa kiểm tra | ứng viên |  |
| Canvas | Borjampm | [repo](https://github.com/Borjampm/bb-plugin-canvas) | 100 | Gives every thread a shared tldraw canvas that agents draw diagrams on, animate… | chưa kiểm tra | ứng viên |  |
| Better LaTeX | ZhenHuangLab | [repo](https://github.com/ZhenHuangLab/bb-better-latex) | 89 | Renders $...$ and leftover \[...\] / \(...\) math in BB chat. | chưa kiểm tra | ứng viên |  |
| Thread Images | kartollikaa | [repo](https://github.com/kartollikaa/bb-plugin-thread-images) | 47 | Shows every image an agent opens right in the thread. Click one to see it full … | chưa kiểm tra | ứng viên |  |
| Thread Pages | BartSoj | [repo](https://github.com/unifedev/bb-thread-pages) | 45 | Gives every agent session a web page it writes for its task, and lets you answe… | chưa kiểm tra | ứng viên |  |
| Color Swatches | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/color-swatches) | 33 | Shows a color chip beside CSS values in messages, code, and diffs, so you can r… | chưa kiểm tra | ứng viên |  |
| Iris | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-iris) | 25 | Turns agent replies into live cards you can use: charts, test runs, decisions, … | chưa kiểm tra | ứng viên |  |
| Impromptu UI | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-impromptu-ui) | 24 | Turn your agent's walls of text into interfaces you can click. Triage a milesto… | chưa kiểm tra | ứng viên |  |
| Table Expand | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-table-expand) | 17 | Opens any markdown table in a thread full width, the way bb already expands ima… | chưa kiểm tra | ứng viên |  |
| Mesh Gradient | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/mesh-gradient) | 5 | Design mesh gradients beside a thread and hand the exact values to your agent. … | chưa kiểm tra | ứng viên |  |
| MD Prompt | AdzeB | [repo](https://github.com/AdzeB/bb-plugin-md-prompt) | 4 | Read Markdown and code with live formatting as you write your prompt. Code fenc… | chưa kiểm tra | ứng viên |  |
| Diagram Fences | architawr | [repo](https://github.com/architawr/bb-plugin-diagram-fences) | 3 | Draws PlantUML, Graphviz, D2 and the rest of the Kroki diagram family in chat a… | chưa kiểm tra | ứng viên |  |
| OpenUI Live Replies | ahsan7162 | [repo](https://github.com/ahsan7162/bb-plugin-openui) | 2 | Turns agent replies into dashboards, reports, plans and forms you can read at a… | chưa kiểm tra | ứng viên |  |
| Syns | BartSoj | [repo](https://github.com/synsdev/syns-bb-plugin) | 2 | Lets the pages your agents write read and save your Syns files, so a task board… | chưa kiểm tra | ứng viên |  |

## Phần cũ: hagi-composer

Ô nhập tin: gợi ý prompt, cải thiện prompt, phím gửi, emoji, dán thuần text, hàng đợi.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (23, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Prompt Enhancer | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-prompt-enhancer) | 205 | Rewrites the composer draft into a clearer prompt through a hidden bb thread, k… | chưa kiểm tra | ứng viên |  |
| Re-phrase | suiramdev | [repo](https://github.com/suiramdev/bb-plugin-rephrase) | 61 | Adds a Re-phrase button to the prompt input that rewrites your draft with an ag… | chưa kiểm tra | ứng viên |  |
| Prompts | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-prompts) | 51 | Stashes prompts you write while an agent is busy and injects, schedules, or aut… | chưa kiểm tra | ứng viên |  |
| Next Prompt | CrazyCoder | [repo](https://github.com/CrazyCoder/bb-plugin-next-prompt) | 49 | Shows up to three prompts you are likely to type next after each finished turn,… | chưa kiểm tra | ứng viên |  |
| Followups | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-followups) | 40 | Turn a finished answer into your next message: pick one of its suggested follow… | chưa kiểm tra | ứng viên |  |
| Composer Predictions | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-composer-predictions) | 39 | Suggests the message you're likely to send next as ghost text in the empty comp… | chưa kiểm tra | ứng viên |  |
| Quick Chat | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/quick-chat) | 37 | Ask a question in a floating chat window without adding a thread to your sideba… | chưa kiểm tra | ứng viên |  |
| Hands-Free | mattwynne | [repo](https://github.com/mattwynne/bb-plugin-hands-free) | 18 | Talk to BB threads on iPhone and hear replies in Microsoft Edge neural voices. … | chưa kiểm tra | ứng viên |  |
| Prompt Improver | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/improve-prompt) | 18 | Turns a rough draft into a clear, complete prompt that you review before sendin… | chưa kiểm tra | ứng viên |  |
| Quick Compose | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/quick-compose) | 14 | Start a thread from a floating composer without leaving the page you’re on. Ope… | chưa kiểm tra | ứng viên |  |
| Smart Queue | patleeman | [repo](https://github.com/patleeman/bb-plugins/tree/HEAD/packages/bb-plugin-smart-queue) | 12 | Routes each message you send to a busy thread: corrections steer the running tu… | chưa kiểm tra | ứng viên |  |
| Ultra Launcher | dillionverma | [repo](https://github.com/dillionverma/bb-plugin-ultra-launcher) | 11 | Start a BB thread from any screen with Cmd+N, without leaving the thread you ar… | chưa kiểm tra | ứng viên |  |
| Quick Thread | marospekarik | [repo](https://github.com/marospekarik/bb-plugin-quick-thread) | 10 | Opens a floating new-thread composer from anywhere with Ctrl/Cmd+N, so you can … | chưa kiểm tra | ứng viên |  |
| Dictation Shortcuts | architawr | [repo](https://github.com/architawr/bb-plugin-dictation-shortcuts) | 9 | Dictate into a BB draft by holding Space, then release to finish. Enter finishe… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| HashStash | StreamlinedStartup | [repo](https://github.com/StreamlinedStartup/hashstash) | 8 | Reuse saved prompts in any BB chat and edit them before sending. Type # to sear… | chưa kiểm tra | ứng viên |  |
| Nudge | e-simpson | [repo](https://github.com/e-simpson/bb-plugin-nudge) | 6 | Continue or retry the agent from an empty composer. Play replaces Send while th… | chưa kiểm tra | ứng viên |  |
| Quick Reply | mturilin | [repo](https://github.com/mturilin/bb-plugin-quick-reply) | 5 | Give your agent quick feedback by clicking on which lines you agree and disagre… | chưa kiểm tra | ứng viên |  |
| Chat Dock | nfour | [repo](https://github.com/nfour/bb-plugins/tree/HEAD/bb-plugin-chat-dock) | 4 | Write your next message beside the diff, file or tab you are reading: the compo… | chưa kiểm tra | ứng viên |  |
| Composer Auto-collapse | lalitjeevanrao | [repo](https://github.com/lalitjeevanrao/bb-plugins/tree/HEAD/packages/bb-plugin-composer-autocollapse) | 4 | Keep the prompt box compact when you click away or leave it idle, with drafts l… | chưa kiểm tra | ứng viên |  |
| Ctrl+Enter Send | artbear | [repo](https://github.com/artbear/bb-plugin-ctrl-enter-send) | 3 | Send messages with the shortcut you choose: Ctrl+Enter, Enter, or Shift+Enter. … | chưa kiểm tra | ứng viên |  |
| Emoji Picker | brsbl | [repo](https://github.com/brsbl/bb-plugins) | 2 | Add emojis to the composer. Type : to open the picker and replace the colon wit… | chưa kiểm tra | ứng viên |  |
| Skill Dial | JonniK | [repo](https://github.com/jonnik-bb-plugins/bb-plugin-skill-dial) | 1 | Run your go-to skills in one tap from chips beside the send button, instead of … | chưa kiểm tra | ứng viên |  |
| Plain Paste | dimiboi | [repo](https://github.com/dimiboi/bb-plugin-plain-paste) |  | Pastes only the text of the clipboard into the message box with ⇧⌘V, never its … | chưa kiểm tra | ứng viên |  |
