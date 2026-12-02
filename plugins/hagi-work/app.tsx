import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { FlowRunBanner } from "./features/flows/run-banner";
import { FlowRunCard } from "./features/flows/run-card";
import { FLOW_PANEL_PATH, FlowPanel } from "./features/flows/flow-panel";
import "./features/flows/flows.css";
import { TASKS_PANEL_PATH, TasksPanel } from "./features/tasks/tasks-panel";
import "./features/tasks/tasks.css";

export default definePluginApp((app) => {
  // Đăng ký slot ở đây. Mỗi tính năng đọc công tắc của nó và không hiển thị gì nếu đang tắt.
  // Flow: banner trên ô soạn của thread sở hữu run + thẻ run từ `::graph-run{run="…"}` (tool hagi_flow_run bảo agent chèn).
  app.composer.customize({
    id: "hagi-flow-run",
    scopes: ["thread"],
    banners: [{ id: "run", component: FlowRunBanner, chrome: "bare" }],
  });
  app.slots.messageDirective({ id: "graph-run", component: FlowRunCard });
  // Trang Flow ở thanh trái: danh sách flow/mẫu/run. Công tắc `flows` tắt thì trang chỉ hiện một dòng báo.
  app.slots.navPanel({ id: "flow", title: "Flow", icon: "Workflow", path: FLOW_PANEL_PATH, component: FlowPanel });
  // Bảng Việc đồng bộ GitHub: công tắc `tasks` tắt thì trang chỉ hiện một dòng báo.
  app.slots.navPanel({ id: "tasks", title: "Tasks", icon: "ListChecks", path: TASKS_PANEL_PATH, component: TasksPanel });
});
