import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { FlowRunBanner } from "./features/flows/run-banner";
import { FlowRunCard } from "./features/flows/run-card";
import "./features/flows/flows.css";

export default definePluginApp((app) => {
  // Đăng ký slot ở đây. Mỗi tính năng đọc công tắc của nó và không hiển thị gì nếu đang tắt.
  // Flow: banner trên ô soạn của thread sở hữu run + thẻ run từ `::graph-run{run="…"}` (tool hagi_flow_run bảo agent chèn).
  app.composer.customize({
    id: "hagi-flow-run",
    scopes: ["thread"],
    banners: [{ id: "run", component: FlowRunBanner, chrome: "bare" }],
  });
  app.slots.messageDirective({ id: "graph-run", component: FlowRunCard });
});
