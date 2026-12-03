import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { PromptWandButton } from "./features/prompt-wand/PromptWandButton";

export default definePluginApp((app) => {
  // Nút đũa phép (tính năng prompt-wand). Tự ẩn khi công tắc promptOptimizer của hagi-ledger tắt.
  app.composer.customize({
    id: "prompt-wand",
    actions: [{ id: "prompt-wand", component: PromptWandButton }],
  });
});
