import {
  experimental_useSidebarThreads,
  useSettings,
  type ExperimentalThreadHeaderRowProps,
} from "@get-bb/plugin-sdk/app";

// shortcut: tối đa 10 tab, không cuộn ngang; nếu dự án có nhiều thread hơn thì thêm cuộn/menu "…".
const MAX_TABS = 10;

// Dải tab giống Synara: các thread cùng dự án, bấm để chuyển. Tắt công tắc thì không chiếm chỗ.
export function ThreadTabs({ threadId, projectId }: ExperimentalThreadHeaderRowProps) {
  const { values } = useSettings();
  const { threads } = experimental_useSidebarThreads();
  if (values?.threadTabsEnabled !== true) return null;

  const tabs = threads.filter((t) => t.projectId === projectId && !t.isHidden);
  if (tabs.length < 2) return null;
  // Giữ thread đang mở trong danh sách dù nó nằm ngoài 10 thread đầu.
  const shown = tabs.slice(0, MAX_TABS);
  if (!shown.some((t) => t.id === threadId)) {
    const current = tabs.find((t) => t.id === threadId);
    if (current) shown[shown.length - 1] = current;
  }

  return (
    <nav
      aria-label="Thread tabs"
      className="flex min-w-0 items-end gap-1 overflow-x-auto border-b border-border px-2 pt-1"
    >
      {shown.map((t) => {
        const active = t.id === threadId;
        return (
          <a
            key={t.id}
            href={t.href}
            aria-current={active ? "page" : undefined}
            title={t.displayTitle}
            className={
              "max-w-52 shrink-0 truncate rounded-t-lg px-3 py-1.5 text-sm " +
              (active
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground")
            }
          >
            {t.displayTitle}
          </a>
        );
      })}
    </nav>
  );
}
