import {
  experimental_InfoSection as InfoSection,
  experimental_ProviderIcon as ProviderIcon,
  experimental_ThreadContextCardRow as CardRow,
  experimental_useEnvironment,
  experimental_useProviders,
  experimental_useRpcQuery,
  experimental_useThread,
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
  harness: { vi: "Harness · Model", en: "Harness · Model" } as Text,
  notepad: { vi: "Notepad", en: "Notepad" } as Text,
  notepadHint: { vi: "Ghi chú riêng cho thread này (lưu trong trình duyệt)", en: "Notes for this thread (saved in this browser)" } as Text,
  stop: { vi: "Dừng", en: "Stop" } as Text,
  noUsage: { vi: "Chưa đọc được usage", en: "Usage unavailable" } as Text,
  unauth: { vi: "Máy này chưa đăng nhập tài khoản", en: "Machine not signed in" } as Text,
  noUsageApi: { vi: "Harness này chưa có API usage", en: "This harness has no usage API" } as Text,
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

// Phần chung của hợp đồng `provider-usage.v1` (xem bb plugin rpc inspect provider-claude-code).
// Hợp đồng viết tay (không dùng defineRpcContract: bản cài từ git không có SDK để build phía app).
const usageContract = {
  "provider-usage.v1.listResources": {
    input: z.object({}),
    output: z.object({
      resources: z.array(
        z.object({ id: z.string(), scope: z.object({ kind: z.string(), hostId: z.string().optional(), hostName: z.string().optional() }).optional() }),
      ),
    }),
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

// Tài khoản/usage của harness. Chỉ gọi khi mở rộng dòng, và chỉ với harness có `maintenance.usage`.
// Usage được liệt kê theo từng máy: lấy mục của máy chạy thread (hostId), không có thì mục đầu tiên.
function UsageRows({ pluginId, hostId, lang }: { pluginId: string; hostId: string | undefined; lang: "vi" | "en" }) {
  const list = experimental_useRpcQuery({
    pluginId,
    contract: usageContract,
    method: "provider-usage.v1.listResources",
    input: {},
  });
  const resources = list.data?.resources ?? [];
  const resource = resources.find((r) => r.scope?.hostId === hostId) ?? resources[0];
  const resourceId = resource?.id;
  const one = experimental_useRpcQuery({
    pluginId,
    contract: usageContract,
    method: "provider-usage.v1.getResource",
    input: { resourceId: resourceId ?? "", refresh: false },
    enabled: resourceId !== undefined,
  });
  const usage = one.data?.usage;
  if (!usage) return <CardRow label={pick(lang, t.noUsage)} />;
  if (usage.status !== "ok" || !usage.windows?.length) {
    const host = resource?.scope?.hostName;
    if (usage.status === "unauthenticated") {
      return <CardRow label={pick(lang, t.unauth)} title={host} trailing={host} />;
    }
    return <CardRow label={pick(lang, t.noUsage)} trailing={usage.status} />;
  }
  return (
    <>
      {usage.planLabel ? <CardRow label={usage.planLabel} /> : null}
      {usage.windows.map((w) => (
        <CardRow
          key={w.id}
          label={w.label}
          title={w.resetsAt ? `${pick(lang, t.resets)}: ${new Date(w.resetsAt).toLocaleString()}` : undefined}
          trailing={`${Math.round(w.usedPercent)}%`}
        />
      ))}
    </>
  );
}

// Dòng "Harness · Model" của thread; bấm để mở/đóng trạng thái tài khoản của harness đó.
export function HarnessSection({ threadId, environment }: ExperimentalThreadContextCardProps) {
  const { on, lang } = useEnabled();
  const sdk = useSdk();
  const hostId = experimental_useEnvironment(environment?.id ?? "").environment?.host?.id;
  const [open, setOpen] = useState(false);
  const { providers } = experimental_useProviders();
  const { thread } = experimental_useThread(threadId);
  const loadOptions = useCallback(() => sdk.threads.defaultExecutionOptions({ threadId }), [sdk, threadId]);
  const options = usePolled(on, loadOptions);
  const info = { model: options?.model, reasoning: options?.reasoningLevel };
  const provider = providers.find((p) => p.id === thread?.providerId);
  if (!on || !provider) return null;
  const hasUsage = provider.maintenance.usage;
  // Hàng chật: model ở dòng riêng, mức reasoning nằm bên phải.
  return (
    <InfoSection label={pick(lang, t.harness)}>
      <CardRow
        leading={<ProviderIcon providerKind="agent" provider={provider} />}
        label={provider.displayName}
        trailing={hasUsage ? (open ? "▾" : "▸") : undefined}
        title={hasUsage ? undefined : pick(lang, t.noUsageApi)}
        onClick={hasUsage ? () => setOpen((v) => !v) : undefined}
      />
      {info.model ? <CardRow label={info.model} title={info.reasoning ?? undefined} trailing={info.reasoning} /> : null}
      {open && hasUsage ? <UsageRows pluginId={provider.pluginId} hostId={hostId} lang={lang} /> : null}
    </InfoSection>
  );
}

// Notepad riêng cho từng thread, chỉ người dùng đọc (agent không thấy).
// shortcut: lưu trong localStorage của trình duyệt (không đồng bộ giữa máy); cần đồng bộ thì chuyển sang RPC phía server.
export function NotepadSection({ threadId }: ExperimentalThreadContextCardProps) {
  const { on, lang } = useEnabled();
  const key = `hagi-shell:notepad:${threadId}`;
  const [text, setText] = useState(() => localStorage.getItem(key) ?? "");
  useEffect(() => setText(localStorage.getItem(key) ?? ""), [key]);
  if (!on) return null;
  return (
    <InfoSection label={pick(lang, t.notepad)}>
      <textarea
        value={text}
        rows={4}
        placeholder={pick(lang, t.notepadHint)}
        className="w-full resize-y rounded-md border border-border bg-transparent p-2 text-xs"
        onChange={(e) => {
          setText(e.target.value);
          localStorage.setItem(key, e.target.value);
        }}
      />
    </InfoSection>
  );
}
