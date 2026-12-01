# Nguồn gốc code đã chuyển

Mỗi lần chuyển code từ plugin của người khác vào bộ này, ghi một dòng. Chưa chuyển gì thì để trống.

| Tính năng của bạn | Plugin của bạn | Plugin gốc | Repo | Commit gốc | Tác giả | Giấy phép | Phần đã dùng | Ngày |
|---|---|---|---|---|---|---|---|---|
| Bảng màu, thẻ, chuyển động (`kit/`) | dùng chung | kit paseo-hagi | `D:\DEV\paseo_workbench\paseo-hagi\kit` (local) | — | HaGi | của HaGi | Giá trị 14 màu, độ nhạt, bo thẻ, thời lượng chuyển động; thuật toán `hueFor` (FNV + avalanche); code viết lại cho web | 2026-12-01 |
| Độ rộng khung chat | hagi-shell (trước là hagi-appearance) | Chat Width | https://github.com/werserk/bb-plugin-chat-width | c568d72 | werserk | MIT | Các CSS selector (`[data-thread-window]`, `.chat-prompt-box`...) và ý tưởng đặt biến `max-width`; code React/settings viết lại | 2026-11-19 |
| Flow — luồng chạy theo bước (`features/flows/`) | hagi-work | Graph Studio | https://github.com/sajov/bb-plugins/tree/HEAD/bb-plugin-graph-studio | 532ed9f (v0.1.4) | sajov | MIT (bản sao `features/flows/LICENSE`) | Chép nguyên `lib/` graph, runtime, checkpointer, store, approval, describe, activity, orphans, model-check, workspace, skill-catalog, crew (để ngủ), templates (flow mẫu, giữ theo HaGi 2026-12-01) và `server.ts`. Đã đổi: bỏ RPC canvas, tool `graph_studio_*` → `hagi_flow_*`, lệnh `bb hagi-flow`, thêm `projectId` cho flow. Thêm 2026-12-01: ý `run-card.tsx`, `run-banner.tsx` (viết lại, không nút mở panel). Giai đoạn 2 bước 1 (2026-12-01): chép `graph-canvas.tsx`, `lib/layout.ts`, `lib/edge-state.ts` (đổi kiểu CanvasRun), rút gọn `use-media-query` → `lib/media.ts`, ý `statusesFromRun/useNow/travelledEdges/liveEdges` → `run-visual.ts`; chữ giao diện qua `useT`, `cn` tự viết | 2026-12-01 |
