import { experimental_useRpcMutation, experimental_useRpcQuery } from "@get-bb/plugin-sdk/app";
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { pick, type Lang, type Text } from "../../i18n";
import { PROMPT_STYLES, promptOptimizerMethods, type OptimizerSettings } from "./schema";

// Form cài đặt của Ledger: nút chọn ngôn ngữ ở trên cùng, rồi 2 khung có nút mở/đóng.
// Địa chỉ và khoá lưu khi rời ô; công tắc, kiểu, model lưu ngay khi bấm.

const t = {
  magpieTitle: { vi: "Cấu hình Magpie", en: "Magpie settings" } as Text,
  url: { vi: "Địa chỉ Magpie", en: "Magpie address" } as Text,
  urlHint: { vi: "Ví dụ http://<ip-tailnet>:3425. Không kèm /v1.", en: "For example http://<tailnet-ip>:3425. Without /v1." } as Text,
  key: { vi: "Khoá Magpie", en: "Magpie key" } as Text,
  keySet: { vi: "Đã lưu. Gõ khoá mới để thay.", en: "Saved. Type a new key to replace it." } as Text,
  keyClear: { vi: "Xoá khoá", en: "Clear key" } as Text,
  optTitle: { vi: "Tối ưu prompt", en: "Prompt optimizer" } as Text,
  style: { vi: "Kiểu prompt", en: "Prompt style" } as Text,
  styles: {
    // Tên người dùng đặt: be-ambitious → "Chuyên gia", be-delusional → "Tham vọng".
    ambitious: { vi: "Chuyên gia", en: "Expert" } as Text,
    delusional: { vi: "Tham vọng", en: "Ambitious" } as Text,
  } satisfies Record<(typeof PROMPT_STYLES)[number], Text>,
  enable: { vi: "Bật tối ưu prompt", en: "Enable prompt optimizer" } as Text,
  on: { vi: "Bật", en: "On" } as Text,
  model: { vi: "Model prompt", en: "Prompt model" } as Text,
  modelHint: {
    vi: "Bấm một model để dùng cho nút đũa phép. Plugin không tự đổi model.",
    en: "Click a model to use it for the magic-wand button. The plugin never changes it on its own.",
  } as Text,
  off: { vi: "Bật tối ưu prompt để tải danh sách model.", en: "Turn the optimizer on to load the model list." } as Text,
  loading: { vi: "Đang tải danh sách model từ Magpie…", en: "Loading models from Magpie…" } as Text,
  empty: { vi: "Magpie chưa có model nào.", en: "Magpie lists no models." } as Text,
  reload: { vi: "Tải lại", en: "Reload" } as Text,
  missing: {
    vi: "Model đang lưu không còn trong Magpie. Hãy chọn model khác.",
    en: "The saved model is no longer in Magpie. Pick another one.",
  } as Text,
  loadFail: { vi: "Không lấy được danh sách model từ Magpie.", en: "Could not load the model list from Magpie." } as Text,
  saveFail: { vi: "Không lưu được. Thử lại.", en: "Could not save. Try again." } as Text,
  loadSettingsFail: { vi: "Không đọc được cài đặt.", en: "Could not read the settings." } as Text,
  collapse: { vi: "Thu gọn", en: "Collapse" } as Text,
  expand: { vi: "Mở rộng", en: "Expand" } as Text,
};

const LANGS: [Lang, string][] = [["vi", "Tiếng Việt"], ["en", "English"]];
const small: CSSProperties = { fontSize: 13 };
const input: CSSProperties = { ...small, width: "100%", height: 34, padding: "0 10px", borderRadius: 6, background: "transparent", color: "inherit" };

function Group({ title, collapse, expand, children }: { title: string; collapse: string; expand: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="rounded-lg border border-border" style={{ padding: "14px 16px" }}>
      <div className="flex items-center justify-between">
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{title}</h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={open ? collapse : expand}
          title={open ? collapse : expand}
          onClick={() => setOpen(!open)}
          className="rounded-md border border-border text-muted-foreground hover:text-foreground"
          style={{ width: 30, height: 30 }}
        >
          {open ? "▾" : "▸"}
        </button>
      </div>
      {/* hidden thay vì gỡ ra, để chữ đang gõ dở không mất khi thu gọn */}
      <div id={id} hidden={!open} style={{ marginTop: 12 }}>
        {children}
      </div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col" style={{ gap: 4 }}>
      <span style={{ ...small, fontWeight: 600 }}>{label}</span>
      {children}
      {hint && <span className="text-muted-foreground" style={{ fontSize: 12 }}>{hint}</span>}
    </label>
  );
}

export function OptimizerSettingsForm() {
  const q =experimental_useRpcQuery({ contract: promptOptimizerMethods, method: "ledger_get_settings", input: {} });
  const save = experimental_useRpcMutation({ contract: promptOptimizerMethods, method: "ledger_save_settings" });

  // Giá trị đã lưu (từ máy chủ) và chữ đang gõ trong 2 ô địa chỉ/khoá.
  const [saved, setSaved] = useState<(OptimizerSettings & { hasKey: boolean }) | null>(null);
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (q.data && saved === null) {
      setSaved(q.data);
      setUrl(q.data.url);
    }
  }, [q.data, saved]);

  const lang: Lang = saved?.language ?? "vi";
  const on = saved?.enabled === true;
  const models = experimental_useRpcQuery({
    contract: promptOptimizerMethods,
    method: "ledger_list_models",
    input: {},
    enabled: on,
  });

  const commit = async (patch: Parameters<typeof save.mutate>[0]) => {
    setErr(null);
    try {
      const next = await save.mutate(patch);
      setSaved(next);
      if ("key" in patch) setKey("");
      // Địa chỉ, khoá hoặc công tắc đổi thì danh sách model phải tải lại.
      if ("url" in patch || "key" in patch || "enabled" in patch) void models.refetch();
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : pick(lang, t.saveFail));
    }
  };

  if (q.error) return <div className="text-xs text-destructive">{pick(lang, t.loadSettingsFail)}</div>;
  if (!saved) return null;

  const list = models.data?.models ?? [];
  const missing = saved.model !== "" && models.data !== undefined && !list.includes(saved.model);
  const busy = save.isPending;

  return (
    <div className="flex flex-col" style={{ gap: 14 }}>
      <div className="flex items-center justify-between" role="group" aria-label="Ngôn ngữ / Language">
        <span style={{ ...small, fontWeight: 600 }}>Ngôn ngữ / Language</span>
        <div className="flex" style={{ gap: 8 }}>
          {LANGS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={busy}
              aria-pressed={value === saved.language}
              onClick={() => value !== saved.language && void commit({ language: value })}
              className={`rounded-md border ${value === saved.language ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
              style={{ ...small, padding: "5px 12px" }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <Group title={pick(lang, t.magpieTitle)} collapse={pick(lang, t.collapse)} expand={pick(lang, t.expand)}>
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14, alignItems: "start" }}>
          <Field label={pick(lang, t.url)} hint={pick(lang, t.urlHint)}>
            <input
              className="border border-border"
              style={input}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => url.trim() !== saved.url && void commit({ url: url.trim() })}
            />
          </Field>
          <Field label={pick(lang, t.key)} hint={saved.hasKey ? pick(lang, t.keySet) : undefined}>
            <div className="flex" style={{ gap: 8 }}>
              <input
                className="border border-border"
                style={input}
                type="password"
                autoComplete="off"
                value={key}
                placeholder={saved.hasKey ? "••••••••" : ""}
                onChange={(e) => setKey(e.target.value)}
                onBlur={() => key.trim() !== "" && void commit({ key: key.trim() })}
              />
              {saved.hasKey && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void commit({ key: "" })}
                  className="text-muted-foreground hover:text-foreground"
                  style={{ ...small, whiteSpace: "nowrap" }}
                >
                  {pick(lang, t.keyClear)}
                </button>
              )}
            </div>
          </Field>
        </div>
      </Group>

      <Group title={pick(lang, t.optTitle)} collapse={pick(lang, t.collapse)} expand={pick(lang, t.expand)}>
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14, alignItems: "end" }}>
          <Field label={pick(lang, t.style)}>
            <select
              className="border border-border"
              style={input}
              value={saved.style}
              disabled={busy}
              onChange={(e) => void commit({ style: e.target.value as OptimizerSettings["style"] })}
            >
              {PROMPT_STYLES.map((s) => (
                <option key={s} value={s}>
                  {pick(lang, t.styles[s])}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-center" style={{ justifySelf: "end", gap: 10, height: 34 }}>
            <span className="text-muted-foreground" style={small}>{pick(lang, t.on)}</span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={pick(lang, t.enable)}
              disabled={busy}
              onClick={() => void commit({ enabled: !on })}
              className={`relative rounded-full ${on ? "bg-primary" : "bg-muted"}`}
              style={{ width: 44, height: 24 }}
            >
              <span
                className="absolute rounded-full bg-white"
                style={{ top: 3, left: 3, width: 18, height: 18, transform: on ? "translateX(20px)" : "none", transition: "transform .15s" }}
              />
            </button>
          </div>
        </div>

        <div style={{ marginTop: 14, opacity: on ? 1 : 0.5 }}>
          <div style={{ ...small, fontWeight: 600 }}>{pick(lang, t.model)}</div>
          {!on ? (
            <div className="text-muted-foreground" style={{ fontSize: 12, marginTop: 6 }}>{pick(lang, t.off)}</div>
          ) : models.isLoading ? (
            <div className="text-muted-foreground" style={{ fontSize: 12, marginTop: 6 }}>{pick(lang, t.loading)}</div>
          ) : models.error ? (
            <div className="text-destructive" style={{ fontSize: 12, marginTop: 6 }}>{models.error.message || pick(lang, t.loadFail)}</div>
          ) : list.length === 0 ? (
            <div className="text-muted-foreground" style={{ fontSize: 12, marginTop: 6 }}>{pick(lang, t.empty)}</div>
          ) : (
            <>
              <div className="text-muted-foreground" style={{ fontSize: 12, marginTop: 2 }}>{pick(lang, t.modelHint)}</div>
              <div className="flex flex-wrap" style={{ gap: 8, marginTop: 6 }}>
                {list.map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={busy}
                    aria-pressed={m === saved.model}
                    onClick={() => void commit({ model: m })}
                    className={`rounded-md border ${m === saved.model ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
                    style={{ ...small, padding: "5px 10px" }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </>
          )}
          {on && missing && <div className="text-destructive" style={{ fontSize: 12, marginTop: 6 }}>{pick(lang, t.missing)}</div>}
          {on && (
            <button
              type="button"
              disabled={models.isFetching}
              onClick={() => void models.refetch()}
              className="text-muted-foreground hover:text-foreground"
              style={{ fontSize: 12, marginTop: 6 }}
            >
              {pick(lang, t.reload)}
            </button>
          )}
        </div>
      </Group>

      {err && <div className="text-xs text-destructive">{err}</div>}
    </div>
  );
}
