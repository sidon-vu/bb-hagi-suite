import {
  experimental_InfoSection as InfoSection,
  experimental_ThreadContextCardRow as CardRow,
  experimental_useRpcQuery,
  useSdk,
  useSettings,
  type ExperimentalThreadContextCardProps,
} from "@get-bb/plugin-sdk/app";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { pick, toLang, type Text } from "../i18n";

// Thẻ nổi góc phải thread: chỉ thêm những mục thẻ gốc của BB chưa có
// (Git, PR, máy, thư mục đã có sẵn trong thẻ gốc nên không làm lại).

const POLL_MS = 5000;

const t = {
  tasks: { vi: "Background tasks", en: "Background tasks" } as Text,
  terminals: { vi: "Terminal đang mở", en: "Open terminals" } as Text,
  usage: { vi: "Usage Claude Code", en: "Claude Code usage" } as Text,
  stop: { vi: "Dừng", en: "Stop" } as Text,
  noUsage: { vi: "Chưa đọc được usage", en: "Usage unavailable" } as Text,
  resets: { vi: "Reset", en: "Resets" } as Text,
};

function useEnabled() {
  const { values } = useSettings();
  return { on: values?.environmentCardEnabled === true, lang: toLang(values?.language) };
}

// Gọi lại `load` mỗi 5 giây khi thẻ còn mở; lỗi thì giữ giá trị cũ.
function usePolled<T>(on: boolean, load: () => Promise<T>): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const tick = () => load().then((v) => alive && setValue(v), () => {});
    tick();
    const id = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [on, load]);
  return value;
}

export function BackgroundTasksSection({ threadId }: ExperimentalThreadContextCardProps) {
  const { on, lang } = useEnabled();
  const sdk = useSdk();
  const load = useCallback(() => sdk.threads.experimental_backgroundTasks.list({ threadId }), [sdk, threadId]);
  const data = usePolled(on, load);
  const tasks = data?.backgroundTasks ?? [];
  if (!on || tasks.length === 0) return null;
  return (
    <InfoSection label={pick(lang, t.tasks)} count={tasks.length}>
      {tasks.map((task) => (
        <CardRow
          key={task.itemId}
          label={task.description}
          title={`${task.taskType} · ${task.taskStatus}`}
          trailing={
            task.stoppable ? (
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() =>
                  void sdk.threads.experimental_backgroundTasks.stop({ threadId, itemId: task.itemId })
                }
              >
                {pick(lang, t.stop)}
              </button>
            ) : (
              task.taskStatus
            )
          }
        />
      ))}
    </InfoSection>
  );
}

export function TerminalsSection({ threadId }: ExperimentalThreadContextCardProps) {
  const { on, lang } = useEnabled();
  const sdk = useSdk();
  const load = useCallback(() => sdk.terminals.list({ scope: { kind: "thread", threadId } }), [sdk, threadId]);
  const data = usePolled(on, load);
  const sessions = (data?.sessions ?? []).filter((s) => s.status === "running" || s.status === "starting");
  if (!on || sessions.length === 0) return null;
  return (
    <InfoSection label={pick(lang, t.terminals)} count={sessions.length}>
      {sessions.map((s) => (
        <CardRow key={s.id} label={s.title || s.initialCwd} title={s.initialCwd} trailing={s.status} />
      ))}
    </InfoSection>
  );
}

// Phần của hợp đồng RPC `provider-claude-code` (xem bb plugin rpc inspect provider-claude-code).
// Hợp đồng viết tay (không dùng defineRpcContract: bản cài từ git không có SDK để build phía app).
const usageContract = {
  "provider-usage.v1.listResources": {
    input: z.object({}),
    output: z.object({ resources: z.array(z.object({ id: z.string() })) }),
  },
  "provider-usage.v1.getResource": {
    input: z.object({ resourceId: z.string(), refresh: z.boolean() }),
    output: z.object({
      usage: z.object({
        status: z.string(),
        planLabel: z.string().nullable(),
        // Không đọc accountEmail: không cần và không nên hiện email trong thẻ.
        windows: z
          .array(z.object({ id: z.string(), label: z.string(), usedPercent: z.number(), resetsAt: z.string().nullable() }))
          .optional(),
      }),
    }),
  },
};

// shortcut: chỉ lấy tài khoản đầu tiên của provider; nhiều tài khoản thì cần chọn/hiện từng cái.
export function UsageSection(_props: ExperimentalThreadContextCardProps) {
  const { on, lang } = useEnabled();
  const list = experimental_useRpcQuery({
    pluginId: "provider-claude-code",
    contract: usageContract,
    method: "provider-usage.v1.listResources",
    input: {},
    enabled: on,
  });
  const resourceId = list.data?.resources[0]?.id;
  const one = experimental_useRpcQuery({
    pluginId: "provider-claude-code",
    contract: usageContract,
    method: "provider-usage.v1.getResource",
    input: { resourceId: resourceId ?? "", refresh: false },
    enabled: on && resourceId !== undefined,
  });
  const usage = one.data?.usage;
  if (!on || !usage) return null;
  return (
    <InfoSection label={pick(lang, t.usage)}>
      {usage.status !== "ok" || !usage.windows?.length ? (
        <CardRow label={pick(lang, t.noUsage)} trailing={usage.status} />
      ) : (
        usage.windows.map((w) => (
          <CardRow
            key={w.id}
            label={w.label}
            title={w.resetsAt ? `${pick(lang, t.resets)}: ${new Date(w.resetsAt).toLocaleString()}` : undefined}
            trailing={`${Math.round(w.usedPercent)}%`}
          />
        ))
      )}
    </InfoSection>
  );
}
