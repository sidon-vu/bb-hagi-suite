# hagi-work — Việc và agent

Tasks, workflow, ghi chú, memory, skill, prompt; xem agent đã làm gì (traces, board, tiến độ plan, tóm tắt). Token/hạn mức thuộc hagi-ledger.

Gộp ngày 2026-12-01 từ: `hagi-tasks-memory`, `hagi-agent-insight`. Mỗi phần dưới giữ nguyên bảng của catalog cũ.

## Quyết định đã chốt
- 2026-12-02 — Ghép repo theo checkout (HaGi duyệt): mỗi folder của project BB (máy + đường dẫn) tra repo qua `bb.sdk.hosts.experimental_discoverRepos` của chính máy đó (`lib/checkouts.ts`, cache 5 phút). Máy không tìm thấy folder thì dùng khai tay trong cài đặt `repoOverrides` (`Project @ máy = owner/repo`, nhiều cặp cách nhau `;`). Project BB Tasks liên kết qua `linkedBbProjectId` (`bb tasks project update --link-bb-project`). Bảng Việc có một ô chọn; mỗi lựa chọn = project + repo, kèm tên các máy; project không có repo chỉ hiện việc BB. Đã bỏ `githubRepo` và `taskProject`. Chỉ đồng bộ issue **đang mở** vào project BB Tasks đã liên kết (bảng do plugin tự tạo, xem 2026-12-03). Hai chiều; khi lệch thì GitHub thắng. Không đồng bộ comment. Đổi trạng thái trong BB không tự đóng issue; đóng/mở issue từ BB chỉ khi bấm hai lần xác nhận. Quét 10 phút. Token GitHub theo owner (cách B, HaGi chọn 2026-12-02): 5 cặp ô `githubOwner1..5` (chữ) + `githubToken1..5` (`secret`, lưu kín, không hiện lại) (`lib/tokens.ts`, `tokenMap`); repo dùng token của owner của nó. 2026-12-03 đổi từ một ô `githubToken` dạng `owner=token` sang các cặp ô vì ô secret một dòng không đọc lại được để sửa; ô `githubToken` cũ bị bỏ, phải nhập lại vào cặp ô mới. Không đi qua chat hay file.
- 2026-12-03 — Tự tạo bảng BB Tasks (HaGi duyệt): project BB có repo GitHub mà chưa có bảng liên kết thì plugin tạo bảng (`createProject`) và liên kết qua `linkedBbProjectId`; chạy lúc nạp plugin và mỗi lần đồng bộ. Prefix: cài đặt `trackerPrefixes` (`Tên project=PREFIX`, nhiều cặp cách nhau `;`) ưu tiên; không khai thì sinh từ tên (nhiều từ lấy chữ đầu: SanTaiKhoan → STK; một từ lấy 3 chữ đầu: santaikhoan → SAN). Prefix đã có trong BB Tasks thì bỏ qua, không tạo trùng. Công tắc `autoTracker` (mặc định bật). Tạo bảng không xoá được bằng CLI nên làm có chủ đích. Chưa kiểm: tên trường đầu vào của `createProject` (giả định `name`, `prefix`, `linkedBbProjectId`, xác minh bằng `listProjects` sau khi tạo).
- 2026-12-03 — Backlog (agent nhận từng task): viết lại từ ý tưởng, **không chép code**, vì nguồn đang port chưa rõ giấy phép (không có LICENSE, không rõ repo gốc). Khi có repo gốc và giấy phép cho phép thì mới cân nhắc chép, phải ghi `PROVENANCE.md`. Giai đoạn 1 (đã làm): bảng `backlog_runs` (migration nối sau Việc), logic cột + chọn model, RPC `backlog_runs` và `backlog_pick_model`, công tắc `backlog` mặc định tắt. Chưa có: nguồn task, tool `backlog_*` cho agent, giao diện.
- 2026-12-02 — Skills từng node: ô tích chọn từ danh sách skill (dự án đang chọn → dự án của flow → dự án cá nhân, vì trang Flow thường không có dự án đang chọn; RPC `listSkills` nhận thêm `projectId`, `environmentId: null` nên skill chỉ có trong worktree sẽ thiếu); lưu `name` (khớp catalog khoá và mẫu flow); lỗi hoặc danh sách rỗng thì quay về ô gõ tay; chưa có ô tìm hay nhóm theo phạm vi.
- 2026-12-02 — Loại node `subgraph` và `member` sửa được trong trình sửa: ô "Loại" có thêm 2 loại; subgraph chọn flow khác từ danh sách (bỏ chính nó), ẩn Prompt; member chọn từ `listCrewMembers` (nhận thêm `projectId`), danh sách rỗng thì gõ tay `tên@crew`, ẩn Provider/Model/Skills (Crew tự quyết). Đổi loại thì xoá các ô chỉ thuộc loại cũ (`kindPatch`). Ô chọn Vai chỉ hiện vai chung + vai của dự án sở hữu flow (vai đang gắn vẫn hiện). Member chưa kiểm thật vì Crew chưa cài trên BB.
- 2026-12-02 — Fan-out/handoff trên đường nối: ô "Kiểu đường" (thường / fan-out / handoff) + ô chọn field của node nguồn trong `EdgeConfig`; chỉ làm giao diện, runtime và `validateGraph` đã có từ graph-studio
- 2026-12-02 — Model từng node: ô Provider + Model trong "Nâng cao" của node (RPC `listModels`, hỏi từng provider vì `providers.models` không kèm `providerId` chỉ trả provider mặc định); bỏ chọn provider = kế thừa model thread. Model dự phòng + model theo tài khoản để sau (chờ hagi-ledger)
- 2026-12-02 — Vai (role): lưu riêng bảng `roles` (id, tên, instructions, `projectId` null = chung); node chỉ giữ `roleId` + `instructions` riêng, ghép vào lời nhắc theo thứ tự skill → vai → node → prompt. Vai được tra lúc node chạy (không chụp lại vào run) nên sửa vai thì mọi node đổi theo. Model/quyền của vai để giai đoạn 3.
- 2026-12-01 — Luồng chạy theo bước: gộp `graph-studio` (sajov/bb-plugins, MIT) vào `hagi-work` thành `features/flows/`, **giữ cả trình vẽ kéo thả** (`@xyflow/react`). Ngoại lệ có chủ ý của luật "thư viện canvas nặng → tách". Flow riêng từng dự án; mỗi node có cấu hình, instructions, model mặc định + fallback, chọn model theo tài khoản (cần hagi-ledger). Chi tiết: `plugins/hagi-work/SPEC.md`.
- 2026-12-01 — Canvas (xem hoạt động mọi thread, run flow): làm thành tính năng `canvas` trong `hagi-work`, **sau** trình vẽ flow, dùng chung `@xyflow/react`. Nguồn: `bb-canvas/` của sajov (MIT, commit 532ed9f). Không dùng cho hagi-design (chỉ vẽ cây thread, không phải bảng vẽ tự do).
- 2026-12-01 — Song ngữ vi/en (cài đặt `language`, mặc định `vi`): duyệt, CLI `bb hagi-work`, tên thư viện mẫu theo tiếng (`lib/templates-vi.ts`, chỉ thay chữ còn nguyên bản gốc). Tool và chỉ dẫn agent giữ tiếng Anh.

## Phần cũ: hagi-tasks-memory

Tasks, workflow, ghi chú, memory, skill, thư viện prompt.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
| Việc — bảng theo trạng thái đồng bộ hai chiều với issue GitHub (đang mở), theo project BB | `tasks` | đang làm (`bb plugin build` exit 0, `tsc` exit 0, `node --test` 18/18; đã push `2c868d4`, chưa cài/chưa thử trên BB) | Viết mới; đọc tasks-kanban (MIT) để biết tên RPC của BB Tasks, không chép code | Chỉ cần điền token GitHub; repo lấy theo checkout (máy + folder) qua discover, khai tay `repoOverrides` khi máy không thấy folder; project BB Tasks liên kết qua `linkedBbProjectId`. Đổi trạng thái trong BB không đóng issue; đóng/mở GitHub qua xác nhận hai bước. Ẩn mục Tasks cũ là bước sau |
| Backlog — agent nhận từng task, mỗi lần nhận là một run (thread, model, trạng thái) | `backlog` | đang làm, giai đoạn 1 (`bb plugin build` exit 0, `tsc` exit 0, `node --test` 6/6 cho logic + prompt; store chưa test vì chưa có `better-sqlite3` chạy được; chưa cài/chưa thử trên BB) | Viết lại từ ý tưởng, không chép (nguồn chưa rõ giấy phép) | Chưa có nguồn task, tool `backlog_*`, giao diện. Migration nối sau Việc: `[FLOW, TASK, BACKLOG]` |
| Canvas — xem hoạt động mọi thread + run flow | `canvas` | kế hoạch (sau trình vẽ) | bb-canvas của sajov (chép code, MIT) | Cây dự án → thread → lượt → tool → agent con, trạng thái trực tiếp |
| Flow — luồng chạy theo bước (giai đoạn 1 xong: server + thẻ run + banner) | `flows` | đang làm | Graph Studio (chép code, MIT) | Bộ chạy LangGraph, cổng duyệt trong chat + banner trên ô soạn, thẻ run `::graph-run`, tool `hagi_flow_*`, lệnh `bb hagi-flow`, flow theo dự án (`projectId`). Giai đoạn 2: sơ đồ trong thẻ run, trang Flow, trình sửa kéo thả bản gọn (3a: kéo node, nối đường, thêm/xoá node, đổi nhãn/loại/prompt, chọn dự án, lưu; đã cài và thử ok. 3b: bảng "Nâng cao" của node: skills, fields, routing, onError, giới hạn; điều kiện + nhãn trên từng đường nối; đã cài, HaGi thử ok; thông báo kiểm tra `validateGraph` song ngữ vi/en). Vai (bước 4, cf318ae, đã cài 2026-12-02; HaGi thử ok, chạy thật có vai): bảng `roles`, trang "Vai" trong Flow, node có `roleId` + `instructions`. Chưa có: sửa provider/model từng node, fan-out/handoff trên đường nối, chọn skill từ danh sách, model/quyền mặc định của vai. Bật/tắt cần `bb plugin reload` |

### Plugin tham khảo (88, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Taskboard | MateoCerquetella | [repo](https://github.com/MateoCerquetella/bb-plugins/tree/HEAD/plugins/taskboard) | 450 | Browses and creates project-scoped GitHub, GitLab, Gitea, Linear, or Jira issue… | chưa kiểm tra | ứng viên |  |
| Linear | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-linear) | 286 | Linear inside bb — a list-first issue browser, inbox, and create dialog served … | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Focus Board | cristoslc | [repo](https://github.com/cristoslc/bb-plugin-focus-board) | 216 | A kanban of your bb threads, focused on what needs you first. Group threads by … | chưa kiểm tra | ứng viên |  |
| Checklists | patleeman | [repo](https://github.com/patleeman/bb-plugins/tree/HEAD/packages/bb-plugin-agent-checklists) | 165 | Keeps a persisted set of agent-owned steps attached to each BB thread and conti… | chưa kiểm tra | ứng viên |  |
| Memory Explorer | d-asensio | [repo](https://github.com/d-asensio/bb-plugin-memory-explorer) | 119 | See what your agents remember: BB memory as a searchable table and a zoomable l… | chưa kiểm tra | ứng viên |  |
| Progressive Skill | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-progressive-skill) | 112 | Smart skill index compaction — usage-ranked, budget-capped skill lists so agent… | chưa kiểm tra | ứng viên |  |
| Harness | lutfikeskin | [repo](https://github.com/lutfikeskin/bb-plugin-harness) | 105 | Adds an opt-in Explore, Plan, Worker, Critic, and Promote workflow to BB thread… | chưa kiểm tra | ứng viên |  |
| Worktree Setup | KaviiSuri | [repo](https://github.com/KaviiSuri/bb-plugin-worktree-setup) | 78 | Runs per-repo setup scripts when bb creates a worktree, using a global git post… | chưa kiểm tra | ứng viên |  |
| Jira | Willhong | [repo](https://github.com/Willhong/bb-plugin-jira) | 74 | Browse, edit, and move Jira Cloud issues without leaving BB, and let agents cha… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Project Instructions | Hazihell | [repo](https://github.com/Hazihell/bb-plugin-project-instructions) | 73 | Gives each bb project its own standing instructions and adds them to the system… | chưa kiểm tra | ứng viên |  |
| Dispatch | slogsdon | [repo](https://www.npmjs.com/package/bb-plugin-dispatch) | 66 | Turns a one-liner into a scoped thread in the right project: classifies which b… | chưa kiểm tra | ứng viên |  |
| GTD Sidebar | smsunarto | [repo](https://github.com/smsunarto/bb-plugins/tree/HEAD/plugins/gtd-sidebar) | 63 | Replaces the bb thread list with an inbox that splits threads into Next Action … | chưa kiểm tra | ứng viên |  |
| Graph Studio | sajov | [repo](https://github.com/sajov/bb-plugins/tree/HEAD/bb-plugin-graph-studio) | 61 | Build agent loops that go back when review fails, run them on real BB threads, … | MIT | đã chuyển | commit 532ed9f → `features/flows/` |
| Session Notes | pablooliva | [repo](https://github.com/pablooliva/bb-ide-session-notes-plugin) | 53 | Attaches private, thread-scoped notes to individual bb timeline messages, and n… | chưa kiểm tra | ứng viên |  |
| Chief | divyesh-puri | [repo](https://github.com/divyesh-puri/bb-plugin-chief) | 50 | Coordinates project supervisors that delegate work to managed worker and review… | chưa kiểm tra | ứng viên |  |
| Visual Workflows | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/visual-workflows) | 50 | Connect specialist steps on a canvas and follow their outputs through each run.… | chưa kiểm tra | ứng viên |  |
| Global Workflows | slogsdon | [repo](https://www.npmjs.com/package/bb-plugin-global-workflows) | 48 | Runs bb workflows from any project, from a catalog that lives outside every rep… | chưa kiểm tra | ứng viên |  |
| Sticky Notes | its-rosetta | [repo](https://www.npmjs.com/package/@phosphorco/bb-plugin-sticky-notes) | 48 | Adds shared, movable notes directly to bb threads for asynchronous collaboratio… | chưa kiểm tra | ứng viên |  |
| Floating Notes | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-floating-notes) | 47 | Keep a note beside the work it belongs to, one keystroke from any thread. Notes… | chưa kiểm tra | ứng viên |  |
| Goals | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/goals) | 47 | Keep your personal priorities available when you ask an agent to evaluate an id… | chưa kiểm tra | ứng viên |  |
| UltraGoal | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-ultragoal) | 44 | Keep long-running agent work moving without losing the plan when a thread ends.… | chưa kiểm tra | ứng viên |  |
| Skill Manager | sankalpaacharya | [repo](https://github.com/sankalpaacharya/bb-skill-manager) | 37 | Keep agent skills in sync from one hub. Find skills on skills.sh, install into … | chưa kiểm tra | ứng viên |  |
| Skills | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/skills) | 36 | See every skill a thread's agent can use, where each one comes from and what it… | chưa kiểm tra | ứng viên |  |
| Pulse | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-pulse) | 34 | See what needs you from Slack, Gmail and Calendar on one live board, kept curre… | chưa kiểm tra | ứng viên |  |
| Bookmarks | rebryk | [repo](https://github.com/rebryk/bb-plugins/tree/HEAD/bookmarks) | 32 | Bookmark any chat message and jump back to it from a Bookmarks tab in the threa… | chưa kiểm tra | ứng viên |  |
| Triage | MayankBansal12 | [repo](https://github.com/MayankBansal12/bb-plugin-triage) | 32 | Keep agent tasks, progress, and work that needs your attention in one board. Ru… | chưa kiểm tra | ứng viên |  |
| Work Map | joozio | [repo](https://github.com/joozio/bb-plugin-work-map) | 29 | Spot the work that needs you and manage it without leaving the map. Expand task… | chưa kiểm tra | ứng viên |  |
| Backlog.MD | StreamlinedStartup | [repo](https://github.com/StreamlinedStartup/bb-plugin-backlog) | 28 | Read and edit the Backlog.md files of your BB projects: a live Kanban board for… | chưa kiểm tra | ứng viên |  |
| Autopilots | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/automation-groups) | 27 | Organize scheduled work into folders and control groups together. Inspect run h… | chưa kiểm tra | ứng viên |  |
| Autoresearch | pascal-de-ladurantaye | [repo](https://github.com/pascal-de-ladurantaye/bb-autoresearch) | 27 | Orchestrates autoresearch loops: parallel agent workers try code changes, and o… | chưa kiểm tra | ứng viên |  |
| Software Factory | lpbaril | [repo](https://github.com/lpbaril/bb-plugin-factory) | 27 | Turn requests into reviewed pull requests: a Lead plans tasks, specialist agent… | chưa kiểm tra | ứng viên |  |
| BB Live | jem-computer | [repo](https://github.com/jem-computer/bb-live) | 23 | Talk to BB while your agents work, then redirect threads or start new project w… | chưa kiểm tra | ứng viên |  |
| Workspace Skills | VanDalkvist | [repo](https://github.com/VanDalkvist/bb-plugin-workspace-skills) | 23 | Connect external skill repositories and workspace folders directly to BB withou… | chưa kiểm tra | ứng viên |  |
| Human tasks | kvaliotti | [repo](https://github.com/kvaliotti/bb-plugin-human-tasks) | 21 | Collect the steps only you can do in one checklist, and the agent that asked re… | chưa kiểm tra | ứng viên |  |
| Jira Data Center | mihver1 | [repo](https://github.com/mihver1/bb-plugin-jira-dc) | 21 | Browse and update Jira Data Center issues from BB, and let agents change them o… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Subscriptions | grrowl | [repo](https://github.com/grrowl/bb-subscriptions) | 21 | Get a short message in your thread when a GitHub pull request or Linear issue y… | chưa kiểm tra | ứng viên |  |
| Captain's Deck | deimantasnork | [repo](https://github.com/deimantasnork/bb-plugin-captains-deck) | 20 | Puts a first mate's whole crew on one board, so you only touch the calls that n… | chưa kiểm tra | ứng viên |  |
| Scoped Skills | notpritam | [repo](https://github.com/notpritam/bb-plugin-scoped-skills) | 20 | Give each skill only to the agents, models and projects that should have it, so… | chưa kiểm tra | ứng viên |  |
| Specs | peteabu | [repo](https://github.com/peteabu/bb-plugin-specs) | 20 | Give every project one shared set of spec documents that agents read before the… | chưa kiểm tra | ứng viên |  |
| Apple Style Tasks | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/my-tasks) | 18 | Plan personal work with sections, nested steps and optional agent assistance. R… | chưa kiểm tra | ứng viên |  |
| Hooks | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-hooks) | 18 | Run your own commands and webhooks when BB threads change state, and hold each … | chưa kiểm tra | ứng viên |  |
| Shop Kanban | muhammad-siddeek | [repo](https://github.com/muhammad-siddeek/bb-plugin-shop-kanban) | 18 | Shows your bb threads as cards placed by live state, so you see at a glance whi… | chưa kiểm tra | ứng viên |  |
| Pinned Files & Links | brsbl | [repo](https://github.com/brsbl/bb-plugins) | 16 | Keep a thread's key files and links one click away, in a strip right above the … | chưa kiểm tra | ứng viên |  |
| WakaTime | MayankBansal12 | [repo](https://github.com/MayankBansal12/bb-plugin-wakatime) | 15 | Tracks BB agent working time locally with project, machine, model, concurrency,… | chưa kiểm tra | ứng viên |  |
| Linear Card | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-linear-card) | 14 | See which Linear issue each chat is about, right in the thread header. Click th… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Plan Mode | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-plan-mode) | 14 | Lock agents into a read-only planning phase before they touch code or run comma… | chưa kiểm tra | ứng viên |  |
| Airbender | mturilin | [repo](https://github.com/mturilin/airbender) | 13 | Keep your project's issues beside the agent doing the work. Track beads or GitH… | chưa kiểm tra | ứng viên |  |
| OpenSpec | khaale | [repo](https://github.com/khaale/bb-openspec) | 13 | Browse OpenSpec changes and specifications, track task progress, and launch lin… | chưa kiểm tra | ứng viên |  |
| References | VanDalkvist | [repo](https://github.com/VanDalkvist/bb-plugin-references) | 13 | Organize visual moodboards, design references, and inspirational websites direc… | chưa kiểm tra | ứng viên |  |
| Extella | AnvarBakiyev | [repo](https://github.com/AnvarBakiyev/bb-plugin-extella) | 12 | Lets agents reuse programs that earlier threads already wrote: search them by m… | chưa kiểm tra | ứng viên |  |
| Meetings | AiXenix | [repo](https://github.com/AiXenix/bb-plugin-meetings) | 12 | Keep recordings, transcripts and action items from Zoom, Google Meet, Telemost … | chưa kiểm tra | ứng viên |  |
| Stelow | calionauta | [repo](https://github.com/calionauta/bb-plugin-stelow) | 11 | Stelow turns humans and AI agents into a cross-functional product team: researc… | chưa kiểm tra | ứng viên |  |
| Beads | Jehu | [repo](https://github.com/Jehu/bb-plugin-beads) | 10 | Track issues and dependencies for long-running agent work with beads, so plans … | chưa kiểm tra | ứng viên |  |
| Jira Boards | viartemev | [repo](https://github.com/viartemev/bb-jira) | 10 | Browse your Jira boards beside the chat and add any ticket's current context to… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Productive | kristoffeys | [repo](https://github.com/kristoffeys/bb-plugin-productive) | 10 | Work a Productive.io board without leaving BB, and hand a ticket to an agent in… | chưa kiểm tra | ứng viên |  |
| Floating Timer | VanDalkvist | [repo](https://github.com/VanDalkvist/bb-plugin-timer) | 9 | Run floating focus timers, custom sprints, and pomodoro blocks anywhere in BB. … | chưa kiểm tra | ứng viên |  |
| Loom | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/loom) | 9 | Hand a goal to agents and keep the decisions. A planner turns it into a spec wi… | chưa kiểm tra | ứng viên |  |
| Treelanes | ahmedhesham6 | [repo](https://github.com/ahmedhesham6/bb-plugin-treelanes) | 9 | Take each coding task from idea to merged pull request in its own Git worktree,… | chưa kiểm tra | ứng viên |  |
| Jira Board | ahsan7162 | [repo](https://github.com/ahsan7162/bb-plugin-my-jira) | 8 | See every Jira ticket assigned to you in one bb tab, filtered and grouped the w… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Asana Tasks | etchalon | [repo](https://github.com/etchalon/bb-plugin-asana) | 7 | Work your Asana tickets inside bb: read them, start an agent thread from one, a… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Automation Palette | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-automation-palette) | 7 | Run any bb automation from the quick palette, without opening the Automations p… | chưa kiểm tra | ứng viên |  |
| Noema | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-noema) | 7 | Bridges BB threads to your own Noema server over its Streamable HTTP MCP endpoi… | chưa kiểm tra | ứng viên |  |
| Nudger | ComicBit | [repo](https://github.com/ComicBit/bb-plugin-nudger) | 7 | Agents stop halfway and wait for you to type “go on”. Nudger types it for you: … | chưa kiểm tra | ứng viên |  |
| Orchestrator Mode | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-orchestrator-mode) | 7 | Keep one thread as the planner and send every unit of work to its own worker th… | chưa kiểm tra | ứng viên |  |
| Shipyard | chrisabra-co | [repo](https://github.com/chrisabra-co/bb-plugin-shipyard) | 7 | Drive coding tasks from idea to merge on a Kanban board, and nothing reaches yo… | chưa kiểm tra | ứng viên |  |
| Wiki | himynameisjonas | [repo](https://github.com/himynameisjonas/bb-plugin-wiki) | 7 | Gives your agents a wiki of Markdown notes, so what one thread learns the next … | chưa kiểm tra | ứng viên |  |
| GitHub Projects Board | kleinjm | [repo](https://github.com/kleinjm/bb-plugin-gh-projects-board) | 6 | See what you are actually working on, in the columns your team already agreed o… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Tasks Kanban | levkovalenko | [repo](https://github.com/levkovalenko/bb-tasks-kanban) | 6 | Turn BB's built-in Tasks into a live Kanban board: drag cards across all six st… | chưa kiểm tra | ứng viên |  |
| Browserbase | shriyatheunicorn | [repo](https://github.com/browserbase/bb-plugin) | 5 | Browserbase gives BB a real browser to use the web like a human. Navigate inter… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Elephant Goldfish | Jehu | [repo](https://github.com/Jehu/bb-elephant-goldfish) | 5 | Runs a fresh-context review on every Markdown spec and applies only the changes… | chưa kiểm tra | ứng viên |  |
| OpenSpec Review | nicolay-i | [repo](https://github.com/nicolay-i/bb-plugin-openspec-review) | 5 | Comment on quoted text in OpenSpec proposals, designs and specs, and send the c… | chưa kiểm tra | ứng viên |  |
| Shortcut | andreasmcdermott | [repo](https://github.com/andreasmcdermott/bb-plugin-shortcut) | 5 | Turn your assigned Shortcut stories into agent work in bb. Browse and reorder s… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Mattermost | rhnvrm | [repo](https://github.com/oddship/bb-plugins/tree/HEAD/plugins/mattermost) | 4 | Bring work conversations into your BB threads. Search and link conversations, q… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Autoresearch Self Loop | zom-2018 | [repo](https://github.com/zom-2018/bb-plugin-autoresearch-self-loop) | 3 | Let an agent iterate on one measured metric in your Git checkout, and keep a lo… | chưa kiểm tra | ứng viên |  |
| Lobu | buremba | [repo](https://github.com/lobu-ai/bb-plugin-lobu) | 3 | Starts every thread with what earlier threads learned in your project and saves… | chưa kiểm tra | ứng viên |  |
| Responsibilities | neoromantic | [repo](https://github.com/neoromantic/bb-plugin-responsibilities) | 3 | Find failures, questions and unread results in BB. Filter threads, start child … | chưa kiểm tra | ứng viên |  |
| Side Board | devnoo | [repo](https://github.com/devnoo/bb-side-board) | 3 | See every question, bug and todo your agent raises in one panel beside the thre… | chưa kiểm tra | ứng viên |  |
| trace-mcp | nikolai-vysotskyi | [repo](https://github.com/nikolai-vysotskyi/trace-mcp/tree/HEAD/integrations/bb) | 3 | See repository context and saved decisions beside every bb thread. Search code,… | chưa kiểm tra | ứng viên |  |
| Korey | charpeni | [repo](https://github.com/useshortcut/bb-plugin-korey) | 2 | Bring all your Korey connectors into your coding conversations in bb. Research … | chưa kiểm tra | ứng viên |  |
| BB AIF Helper | ichinya | [repo](https://github.com/ichinya/bb-aif-helper) | 1 | Keep research, plans, checks and commits within reach in every BB thread. A per… | chưa kiểm tra | ứng viên |  |
| Bureaucat | rhnvrm | [repo](https://github.com/oddship/bb-plugins/tree/HEAD/plugins/bureaucat) | 1 | Bring assigned and project tasks into your BB workflow. Sort and filter complet… | chưa kiểm tra | ứng viên |  |
| Scheduled Jobs | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/launchd-jobs) | 1 | Run shell commands on your Mac on a cron schedule or a fixed interval, as launc… | chưa kiểm tra | ứng viên |  |
| Career Hub | Rustam1010 | [repo](https://github.com/Rustam1010/ai-agents/tree/HEAD/plugins/career-hub) |  | Keep every application and its tailored CV in one place. Build a complete caree… | chưa kiểm tra | ứng viên |  |
| Improvado | kommaks-i | [repo](https://github.com/tekliner/improvado-mcp/tree/HEAD/bb-plugin) |  | Connect your agents to Improvado MCP and ask about ads, CRM and analytics data … | chưa kiểm tra | ứng viên |  |
| Kata | zaymonoid | [repo](https://github.com/zaymonoid/bb-kata-tracker) |  | Track and triage kata issues from the keyboard, beside the bb thread doing the … | chưa kiểm tra | ứng viên |  |
| Pad | itsbariscan | [repo](https://github.com/itsbariscan/bb-pad) |  | Keep notes beside your work in a local Markdown outline, with keyboard editing … | chưa kiểm tra | ứng viên |  |
| Prolepsia | danielproj | [repo](https://github.com/danielproj/bb-plugin-prolepsia) |  | Create probabilistic forecasts and check their progress from BB with your Prole… | chưa kiểm tra | ứng viên |  |
| Qlik Sense | xMinor-1 | [repo](https://github.com/xMinor-1/bb-plugins/tree/HEAD/plugins/qlik-sense) |  | Agents read Qlik Sense Enterprise sheets and charts with filters. Sign in once,… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |

## Phần cũ: hagi-agent-insight

Xem agent đã làm gì và tốn gì: traces, board, session log, tiến độ plan, token, tóm tắt.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (60, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Usage Tracker | MateoCerquetella | [repo](https://github.com/MateoCerquetella/bb-plugins/tree/HEAD/plugins/usage-tracker) | 682 | See subscription limits without leaving BB. Track Codex, Claude Code, Cursor, G… | chưa kiểm tra | ứng viên |  |
| Agent Graph | nathancolgate | [repo](https://github.com/nathancolgate/bb-plugin-agent-graph) | 609 | Shows your bb agents as a live node graph of threads, turns, tool calls, subage… | chưa kiểm tra | ứng viên |  |
| Context Meter | Hazihell | [repo](https://github.com/Hazihell/bb-plugin-context-meter) | 405 | Keeps threads in the smart zone, by tracking context against a limit you set ra… | chưa kiểm tra | ứng viên |  |
| Agent Board | aaronphifer | [repo](https://github.com/aaronphifer/bb-plugin-agent-board) | 393 | Follow live BB agent activity, freshness, completion outcomes and monitoring he… | chưa kiểm tra | ứng viên |  |
| Usage | MayankBansal12 | [repo](https://github.com/MayankBansal12/bb-plugin-usage) | 373 | Tracks coding-agent token usage and estimated API cost across enrolled machines. | chưa kiểm tra | ứng viên |  |
| Agent Traces | charpeni | [repo](https://github.com/charpeni/bb-plugins/tree/HEAD/plugins/agent-traces) | 357 | See where your agents' time goes, from every thread down to each command, tool … | chưa kiểm tra | ứng viên |  |
| Burn | kalindudc | [repo](https://github.com/kalindudc/burn) | 334 | See what every agent thread costs in dollars while it runs, per prompt and acro… | chưa kiểm tra | ứng viên |  |
| AI Usage | neoromantic | [repo](https://www.npmjs.com/package/@goodit/bb-plugin-ai-usage) | 231 | See what your team's Claude Code, Codex and Grok subscriptions have left, when … | chưa kiểm tra | ứng viên |  |
| Auto Compact | Dummy-pixel-hash | [repo](https://github.com/Dummy-pixel-hash/bb-plugin-auto-compact) | 225 | Compacts thread context automatically once usage reaches a configurable percent… | chưa kiểm tra | ứng viên |  |
| Agent Calendar | charpeni | [repo](https://github.com/charpeni/bb-plugins/tree/HEAD/plugins/agent-calendar) | 223 | See what your agents worked on and when, as a calendar of work blocks or a week… | chưa kiểm tra | ứng viên |  |
| Usage | iamEvanYT | [repo](https://github.com/iamEvanYT/bb-usage-page) | 215 | Tracks Claude Code, Codex, and Pi token usage with estimated API costs in a bb … | chưa kiểm tra | ứng viên |  |
| Context Health | MacHatter1 | [repo](https://github.com/MacHatter1/bb-context-health) | 170 | See what contributes to your thread’s context usage. Search recorded text, insp… | chưa kiểm tra | ứng viên |  |
| Recap | MacHatter1 | [repo](https://github.com/MacHatter1/bb-recap) | 170 | Generates concise, display-only summaries for BB threads on demand or after the… | chưa kiểm tra | ứng viên |  |
| Headroom | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-headroom) | 123 | Context budget monitoring — tells agents how much of the model's context window… | chưa kiểm tra | ứng viên |  |
| Agent TV | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-agent-tv) | 121 | See what every running agent is doing, and which one needs you, from a live wal… | chưa kiểm tra | ứng viên |  |
| Provider Usage | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-provider-usage) | 109 | Shows how much of each provider's plan is left — every rate-limit window, perce… | chưa kiểm tra | ứng viên |  |
| Antigravity Usage | defacid | [repo](https://github.com/defacid/bb-antigravity-usage) | 96 | See separate Antigravity weekly quota windows for Gemini and Claude/GPT models … | chưa kiểm tra | ứng viên |  |
| Grok Build Usage | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-grok-build-usage) | 80 | Adds live Grok Build subscription and weekly credit usage, including reset timi… | chưa kiểm tra | ứng viên |  |
| Usage Meter | xMinor-1 | [repo](https://github.com/xMinor-1/bb-plugins/tree/HEAD/plugins/usage-meter) | 66 | Shows Claude subscription limits as two rings around a sidebar footer button — … | chưa kiểm tra | ứng viên |  |
| Lanes | slogsdon | [repo](https://www.npmjs.com/package/bb-plugin-lanes) | 59 | Shows every model lane's headroom in one place, adding OpenCode Zen Go and Open… | chưa kiểm tra | ứng viên |  |
| Rtk | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-rtk) | 53 | Agent-invoked shell tool — rewrites commands through the external rtk CLI for f… | chưa kiểm tra | ứng viên |  |
| Claude Switcher | Finolaina | [repo](https://github.com/Finolaina/bb-plugin-claude-switcher) | 51 | See every Claude Code account in one usage panel, pick the account before a new… | chưa kiểm tra | ứng viên |  |
| Pool Usage | rebryk | [repo](https://github.com/rebryk/bb-plugins/tree/HEAD/pool-usage) | 49 | See how much of each provider's capacity is in use and when it frees up, right … | chưa kiểm tra | ứng viên |  |
| Tokenomics | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-tokenomics) | 49 | See what your threads cost in tokens and time, and whether your subscription's … | chưa kiểm tra | ứng viên |  |
| Turn TPS | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-turn-tps) | 40 | Show tokens per second on every completed turn, so a slow answer is visible wit… | chưa kiểm tra | ứng viên |  |
| RPIV Todo | ZhenHuangLab | [repo](https://github.com/ZhenHuangLab/bb-rpiv-todo-renderer) | 34 | Renders Pi rpiv-todo tasks in BB's native composer to-do panel. | chưa kiểm tra | ứng viên |  |
| Usage Bar | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/usage-bar) | 33 | Keep provider quotas and reset times above the sidebar footer. Open quota detai… | chưa kiểm tra | ứng viên |  |
| Plan Progress | mrsu-smirnov | [repo](https://github.com/mrsu-smirnov/bb-plugin-plan-progress) | 32 | Follow the agent's plan above the message box, with stages, steps and status fo… | chưa kiểm tra | ứng viên |  |
| Receipts | ChrBoebel | [repo](https://github.com/ChrBoebel/bb-plugin-receipts) | 30 | Compare coding-agent token usage and estimated API cost in one dashboard. Switc… | chưa kiểm tra | ứng viên |  |
| Limits — usage rings | artwist-polyakov | [repo](https://github.com/artwist-polyakov/bb-plugins/tree/HEAD/limits) | 24 | A floating pill in the bottom-right corner shows how much of your coding-plan q… | chưa kiểm tra | ứng viên |  |
| Cache Watch [Experimental] | SergeyZh | [repo](https://github.com/SergeyZh/bb-plugin-cache-watch) | 20 | See how much prompt caching each turn reuses and what its tokens would cost at … | chưa kiểm tra | ứng viên |  |
| Session Log | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/session-log) | 19 | Check what an agent actually ran, changed and decided, in one live log beside t… | chưa kiểm tra | ứng viên |  |
| Usage Pace | chug2k | [repo](https://github.com/chug2k/bb-plugin-usage-pace) | 19 | Tells you if your current rate lasts until each quota window resets. In bb's us… | chưa kiểm tra | ứng viên |  |
| Catch Up | CrazyCoder | [repo](https://github.com/CrazyCoder/bb-plugin-catchup) | 14 | Shows a short recap above the composer, so you can pick up a thread without rer… | chưa kiểm tra | ứng viên |  |
| Kimi Usage | fgbm | [repo](https://github.com/fgbm/bb-plugin-kimi-usage) | 10 | Shows the Kimi Code 5-hour and monthly limits in bb's usage panel, where no col… | chưa kiểm tra | ứng viên |  |
| Thread Time Machine | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-thread-time-machine) | 10 | Step through everything an agent did in any thread, and diff its file changes b… | chưa kiểm tra | ứng viên |  |
| Usage Limits | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/usage-limits) | 10 | See provider quota windows and reset times without leaving your work. View deta… | chưa kiểm tra | ứng viên |  |
| Flare | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/flare) | 9 | Let an agent tell you what it found while it is still working, not only in the … | chưa kiểm tra | ứng viên |  |
| GitHub Copilot Usage | defacid | [repo](https://github.com/defacid/bb-copilot-usage) | 9 | See GitHub Copilot AI-credit or premium-request usage beside your other BB prov… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Usage Forecast | ponomr | [repo](https://github.com/ponomr/bb-plugin-usage-forecast) | 9 | Forecast whether your Claude Code and Codex limits last until reset, and see ea… | chưa kiểm tra | ứng viên |  |
| Kimi Quota | Anatolt | [repo](https://github.com/Anatolt/bb-plugin-kimi-quota) | 8 | See Kimi Code quota beside Codex and Claude limits in one BB usage card. Shows … | chưa kiểm tra | ứng viên |  |
| Context Katamari | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/context-katamari) | 7 | Shows how full each thread's context window is as a katamari that grows with ev… | chưa kiểm tra | ứng viên |  |
| Higgsfield Credits | VladPolet | [repo](https://github.com/VladPolet/bb-plugin-higgsfield) | 7 | Shows how many Higgsfield credits you have, when they reset, and how many will … | chưa kiểm tra | ứng viên |  |
| Magpie | vaayne | [repo](https://github.com/vaayne/agent-kit/tree/HEAD/bb-extensions/magpie) | 7 | Connect BB to a Magpie gateway and see what your agents cost. The Magpie page s… | chưa kiểm tra | ứng viên |  |
| Model Pricing | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/model-pricing) | 7 | Compare what every AI model costs per million tokens, across Anthropic, OpenAI,… | chưa kiểm tra | ứng viên |  |
| Simple Summaries | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-simple-summaries) | 7 | Keep the latest thread summary in view as small italic text above the composer.… | chưa kiểm tra | ứng viên |  |
| Tracing | viartemev | [repo](https://github.com/viartemev/bb-tracing/tree/HEAD/bb-plugin-tracing) | 7 | See where every second of an agent turn went, one click from the answer it prod… | chưa kiểm tra | ứng viên |  |
| Touch Bar Agent Monitor | MateoCerquetella | [repo](https://github.com/MateoCerquetella/bb-plugins/tree/HEAD/plugins/touchbar) | 6 | Keep BB agent status and guarded controls on a MacBook Pro Touch Bar across eve… | chưa kiểm tra | ứng viên |  |
| Usage Explorer | ahsan7162 | [repo](https://github.com/ahsan7162/bb-plugin-claude-usage) | 6 | See how much of your Claude plan is left and where your AI coding spend went, b… | chưa kiểm tra | ứng viên |  |
| Context Handoff | RoRoGitr | [repo](https://github.com/RoRoGitr/bb-plugin-context-handoff) | 5 | Track context usage as a percentage and safely continue long tasks in fresh thr… | chưa kiểm tra | ứng viên |  |
| Copilot AI Credits | balazstasi | [repo](https://github.com/balazstasi/bb-plugin-copilot-aic-usage) | 5 | Track Copilot AI credits in your BB thread. See this session's usage, today's h… | chưa kiểm tra | ứng viên |  |
| Copilot session credits | lalitjeevanrao | [repo](https://github.com/lalitjeevanrao/bb-plugins/tree/HEAD/packages/bb-plugin-copilot-session-credits) | 3 | Track reported GitHub Copilot credit usage for each BB thread. Click the indica… | chưa kiểm tra | ứng viên |  |
| Subscription Pace | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-subscription-pace) | 2 | See whether every AI subscription you pay for will last until it renews. Tracks… | chưa kiểm tra | ứng viên |  |
| Decisions | robertsinke | [repo](https://github.com/robertsinke/bb-plugin-decisions) | 1 | Gets a probability for a typed question, and keeps the TypeSafe API key in one … | chưa kiểm tra | ứng viên |  |
| OpenTelemetry | lanjak | [repo](https://github.com/lanjak/bb-plugin-otel) | 1 | Send per-turn token, cost and quota data from bb to the OpenTelemetry collector… | chưa kiểm tra | ứng viên |  |
| Project Usage Sort | Willhong | [repo](https://github.com/Willhong/bb-plugin-project-usage-sort) | 1 | Puts the projects you work in most at the top of bb's project lists, re-ranked … | chưa kiểm tra | ứng viên |  |
| Ollama Usage | fgbm | [repo](https://github.com/fgbm/bb-plugin-ollama-usage) |  | Shows what is left in the Ollama Cloud monthly credit pool, with its reset date… | chưa kiểm tra | ứng viên |  |
| Thread Changes Map | jaydeland | [repo](https://github.com/jaydeland/bb-plugin-thread-changes-map) |  | See which parts of your system a thread's work touches, on a live diagram that … | chưa kiểm tra | ứng viên |  |
| Token Pass Pace | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-token-pass-pace) |  | See whether your Vercel Token Pass will last the billing period, before it runs… | chưa kiểm tra | ứng viên |  |
| Usage & Limits | startsevdev | [repo](https://github.com/startsevdev/bb-plugin-usage-and-limits) |  | See whether your quota will last and which threads or recurring jobs used the m… | chưa kiểm tra | ứng viên |  |
