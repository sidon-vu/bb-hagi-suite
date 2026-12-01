# SPEC — hagi-work: Flow (luồng chạy theo bước)

Trạng thái: **nháp chờ HaGi duyệt** (2026-12-01). Quyết định gốc: `catalog/hagi-work.md` mục "Quyết định đã chốt".

## Mục tiêu
Luồng HaGi chốt: ý tưởng → thread phân tích → task BB → duyệt → **chạy flow theo bước** → thread ban đầu giám sát, báo HaGi khi cần duyệt.
Flow này là tính năng của `hagi-work` (thư mục `features/flows/`, công tắc `flows` mặc định tắt), không cài plugin ngoài.

Phải làm được ít nhất luồng `dev-task.yaml` của santaikhoan (22 bước, 3 cổng duyệt, 9 vai, 4 script) ở
`vhagi:/home/hagi/projects/santaikhoan/.paseo/plugins/playbooks/`.

## Nguồn
| Nguồn | Bản | Giấy phép | Dùng |
|---|---|---|---|
| graph-studio (`sajov/bb-plugins/bb-plugin-graph-studio`), clone ở `D:\DEV\research\inbox\sajov__bb-plugins` | commit `532ed9f`, v0.1.4 | MIT | **Chép code** lõi + trình vẽ, ghi `PROVENANCE.md` |
| paseo-playbooks (`lerenn`), clone ở `D:\DEV\paseo_workbench\research\inbox\lerenn__paseo-playbooks` | `5699456` | package.json ghi MIT, repo **không có file LICENSE** | **Chỉ học ý tưởng**, tự viết |
| BB `workflows` (builtin) | — | không công khai | không dùng; không có cổng chờ người |

## Từ graph-studio: lấy gì
| Phần | File gốc | Dòng | Cách làm |
|---|---|---|---|
| Mô hình flow: node, cạnh, điều kiện, vòng lặp, fan-out, kiểm lỗi | `lib/graph.ts` | 2131 | Chép, đổi tên graph → flow, thêm trường mới (dưới) |
| Bộ chạy (LangGraph), giao việc qua `RuntimeHost` | `lib/runtime.ts` | 847 | Chép. Fallback model và tài khoản cắm vào `RuntimeHost.spawn` |
| Lưu tiến độ, chạy tiếp sau khi BB khởi động lại | `lib/checkpointer.ts`, `lib/store.ts` | 737 | Chép, thêm cột `project_id`, `task_key` |
| Cổng duyệt: hỏi trong thread gọi + trong panel | `lib/approval.ts` + tool `answer` | 137 | Chép |
| Trình vẽ kéo thả + bảng cấu hình node | `components/graph-editor.tsx`, `graph-canvas.tsx`, `lib/layout.ts`, `canvas-layer.ts` | ~4370 | Chép, đổi giao diện theo `kit/`, thêm ô cấu hình mới |
| Panel, thẻ run trong tin nhắn, banner trên ô soạn | `graph-studio-panel.tsx`, `run-card.tsx`, `run-banner.tsx`, `run-timeline.tsx` | ~1850 | Chép, đổi giao diện |
| Tool cho agent: list, describe, run, get, save, answer, status | `server.ts` | — | Chép, đổi tên `graph_studio_*` → `hagi_flow_*` |
| Kiểm model có thật, theo dõi hoạt động worker | `lib/model-check.ts`, `lib/activity.ts`, `lib/orphans.ts` | ~400 | Chép |

**Bỏ:** `@hugeicons` (dùng icon của host), RPC `canvasExtensionLayer`. **Giữ** (HaGi đổi 2026-12-01): `lib/templates.ts` (31 flow mẫu; mỗi dự án chọn mẫu rồi sửa, sau thêm flow chuẩn của HaGi), `lib/crew.ts` + node `member` để ngủ.

## Thêm mới (graph-studio không có)
1. **Flow theo dự án.** graph-studio lưu flow dùng chung cho mọi dự án. Ở đây flow có `scope: project | global` và `projectId`.
   Lưu trong DB của plugin; xuất/nhập file `.bb/flows/<id>.flow.json` trong repo dự án để có lịch sử git và review.
2. **Vai (role) dùng lại.** Giống `roles/` của playbooks: tên, instructions, model mặc định, quyền. Node chọn một vai và
   ghi đè từng trường nếu cần. Dùng chung trong dự án; sửa vai thì mọi node dùng vai đó đổi theo.
3. **Cấu hình node đầy đủ** (thêm vào `nodeSchema`):
   - `roleId`, `instructions` (thêm vào sau instructions của vai), `prompt` (đã có)
   - `models`: danh sách theo thứ tự `[chính, fallback 1, fallback 2…]`, mỗi mục `{ providerId, model, reasoningLevel, accountId? }`
   - `timeout`, `retries`, `permission` (mặc định / tự cho phép trong worktree), `readonly`
4. **Fallback model.** Worker lỗi vì provider (hết hạn mức, quá tải, lỗi 5xx) → tạo lại worker với mục kế tiếp trong `models`.
   Lỗi do nội dung thì không đổi model. Ghi model đã dùng vào `node_runs`. Ý tưởng `providers.fallback` + `exhausted_for` của playbooks.
5. **Model theo tài khoản.** Trường `accountId` có sẵn từ giai đoạn 2 nhưng ẩn; chỉ bật khi `hagi-ledger` có danh sách tài khoản.
   `bb provider` hiện không có khái niệm tài khoản (kiểm 2026-12-01).
6. **Bước script** (vd chờ CI, lint): node kiểu `script`, có `poll` và `timeout`, kết quả `pass/fail` đi theo cạnh như node agent.
   Cách chạy lệnh: **cần kiểm ở giai đoạn 3** (server plugin chạy trên vhagi, còn repo dự án có thể ở máy khác).
   Phương án dự phòng: một worker model rẻ chạy lệnh và báo exit code.
7. **Worktree riêng cho mỗi run** (playbooks `isolation: worktree`): run nào đổi code thì mở một worktree mới từ `origin/main`.
8. **Nối với BB Tasks.** Run có `taskKey`. Thẻ task hiện bước x/y, đang chờ duyệt hay lỗi; chạy flow từ task bằng nút hoặc tool.
   Gọi tasks qua `bb.sdk.plugins.callRpc` (listAllTasks, updateTask, comment…).
9. **Gác luồng (warden)** kiểu playbooks, không dùng LLM: báo run đứng yên, cổng mở quá lâu, worker mất.

## Chỗ hiện trên màn hình
| Chỗ | API (SDK 0.6.157) | Hiện gì |
|---|---|---|
| Trang Flow ở thanh trái | `navPanel` | Danh sách flow của dự án, trình vẽ, vai, lịch sử run |
| Tab bên phải thread | `experimental_tab` (graph-studio dùng `threadPanelAction`, **đã bỏ** trong 0.6.157) | Run của thread này, sơ đồ đang chạy |
| Thẻ run trong tin nhắn | `messageDirective` | Sơ đồ nhỏ + bước hiện tại |
| Banner trên ô soạn | `composer.customize` | Run đang chạy / đang chờ duyệt |
| Cổng duyệt | tool `hagi_flow_answer` + panel; xem thêm slot `pendingInteraction` | Câu hỏi + nút duyệt / sửa / huỷ |
| Lệnh | `bb.cli.register` | `bb hagi-work flow list|run|status|export|import` (tên chốt khi code) |

Đã kiểm trong `node_modules/@get-bb/plugin-sdk` 0.6.157 (2026-12-01): có `storage.database`, `storage.migrate`, `agents.registerTool`,
`messageDirective`, `composer.customize`, `navPanel`, `registerMentionProvider`, `threads.spawn`, `experimental_icons`.

## Giai đoạn
| # | Làm | Xong khi |
|---|---|---|
| 1 | Bộ chạy + cổng duyệt + thẻ run + tool cho agent. Flow viết bằng file JSON, chưa có trình vẽ. Lưu theo dự án | Chạy được flow 3 bước (agent → cổng → agent) từ một thread; HaGi duyệt trong chat; thread gọi nhận kết quả |
| 2 | Trình vẽ kéo thả + bảng cấu hình node + vai | Vẽ lại được bản rút gọn của `dev-task.yaml` (khảo sát → spec → cổng A → build → review lặp → cổng C) |
| 3 | Fallback model, bước script, worktree mỗi run, nối BB Tasks, gác luồng | Chạy đủ `dev-task` santaikhoan trên 1 issue nhỏ |
| 4 | Model theo tài khoản | Sau khi `hagi-ledger` có danh sách tài khoản |

Mỗi giai đoạn: chép code kèm ghi `PROVENANCE.md`, cập nhật `catalog/hagi-work.md`, `bb plugin build` pass, cài từ chợ hagi-suite và thấy chạy trên BB.

## Thư viện thêm vào hagi-work
`@langchain/langgraph` (server), `@xyflow/react` (trình vẽ, giai đoạn 2), `zod`. Đây là ngoại lệ có chủ ý của luật tách plugin (HaGi chốt 2026-12-01).

## Rủi ro / chưa kiểm
- graph-studio viết cho SDK `0.6.15`; hagi-work dùng `0.6.157`. Ngoài `threadPanelAction` có thể còn hàm khác đổi tên: chỉ biết khi build.
- Cách tool cho agent nhận `threadId` của thread gọi (graph-studio dựa vào ngữ cảnh lời gọi tool) chưa kiểm trên SDK mới.
- Bước script chạy lệnh ở máy nào: chưa kiểm (giai đoạn 3).
- Theo cập nhật bản gốc: `bb plugin search --json "graph-studio"` so với commit `532ed9f`, ghi ở `docs/TRACKING.md`.
