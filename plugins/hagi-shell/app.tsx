import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { ComposerSurface } from "./features/composer-surface";
import { ChatWidth } from "./features/chat-width";
import { FontScale } from "./features/font-scale";
import { ThreadTabs } from "./features/thread-tabs";
import { BackgroundTasksSection, HarnessSection, NotepadSection, TerminalsSection } from "./features/environment-card";

// Nhóm riêng, xếp sau các nhóm của BB (1_related, 2_changes, 3_storage).
const CARD_GROUP = "4_hagi_environment";

export default definePluginApp((app) => {
  // Giao diện kiểu Synara: mỗi phần có công tắc riêng, mặc định tắt (xem catalog/hagi-shell.md).
  app.slots.experimental_threadHeaderRow({ id: "thread-tabs", order: 0, component: ThreadTabs });
  // Thẻ nổi góc phải thread: 3 mục BB chưa có; mỗi mục tự đọc công tắc environmentCardEnabled.
  app.slots.experimental_threadContextCardSection({ id: "bg-tasks", group: CARD_GROUP, order: 0, component: BackgroundTasksSection });
  app.slots.experimental_threadContextCardSection({ id: "terminals", group: CARD_GROUP, order: 1, component: TerminalsSection });
  app.slots.experimental_threadContextCardSection({ id: "harness", group: CARD_GROUP, order: 2, component: HarnessSection });
  app.slots.experimental_threadContextCardSection({ id: "notepad", group: CARD_GROUP, order: 3, component: NotepadSection });
  // Mỗi tính năng tự đọc công tắc của nó trong component; tắt thì không làm gì.
  app.slots.experimental_appOverlay({ id: "chat-width", component: ChatWidth });
  app.slots.experimental_appOverlay({ id: "font-scale", component: FontScale });
  app.slots.experimental_appOverlay({ id: "composer-surface", component: ComposerSurface });
});
