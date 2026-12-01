import { useState } from "react";
import { motion } from "motion/react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import { closeEditor, saveBot, type BotDraft, type EditorTarget, type MockBot } from "./mock-store";
import type { rpcContract } from "./hagi-contract";
import { useT } from "./use-t";

const COLORS = ["#8b5cf6", "#06b6d4", "#f59e0b", "#ef4444", "#22c55e", "#ec4899"];
const SHAPES: { id: MockBot["shape"]; vi: string; en: string }[] = [
  { id: "round", vi: "Tròn", en: "Round" },
  { id: "square", vi: "Vuông", en: "Square" },
  { id: "hex", vi: "Lục giác", en: "Hexagon" },
];

// Dialog tạo/sửa: live → RPC hb_bot_create/hb_bot_update (CAS); mock → store in-memory.
export function BotEditor({ target, live, bots, refresh }: { target: EditorTarget; live: boolean; bots: MockBot[]; refresh: () => void }) {
  const rpc = useRpc<typeof rpcContract>();
  const t = useT();
  const editing = target.kind === "edit" ? bots.find((bot) => bot.id === target.botId) : undefined;
  const [draft, setDraft] = useState<BotDraft>(() =>
    editing
      ? { name: editing.name, role: editing.role, color: editing.color, shape: editing.shape, soul: editing.soul, memory: editing.memory, playbook: editing.playbook }
      : { name: "", role: "Assistant", color: COLORS[0]!, shape: "round", soul: "", memory: "", playbook: "" },
  );
  const [error, setError] = useState<string | null>(null);
  if (target.kind === "edit" && !editing) return null;

  const set = (patch: Partial<BotDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const [busy, setBusy] = useState(false);
  const submit = () => {
    if (!draft.name.trim()) {
      setError(t("Đặt tên cho bot.", "Give the bot a name."));
      return;
    }
    if (draft.memory.length > 3000) {
      setError(t("MEMORY tối đa 3000 ký tự.", "MEMORY is at most 3000 characters."));
      return;
    }
    const clean = { ...draft, name: draft.name.trim() };
    if (!live) {
      saveBot(clean, editing?.id);
      closeEditor();
      return;
    }
    setBusy(true);
    void (async () => {
      try {
        if (editing) await rpc.call("hb_bot_update", { botId: editing.id, expectedUpdatedAt: editing.updatedAt ?? 0, ...clean });
        else await rpc.call("hb_bot_create", clean);
        refresh();
        closeEditor();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    })();
  };

  return (
    <motion.div className="hagi-bots-editor__backdrop" onClick={closeEditor} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
      <motion.div className="hagi-bots-editor" role="dialog" aria-modal="true" aria-label={editing ? t("Sửa bot", "Edit bot") : t("Tạo bot", "Create bot")} onClick={(event) => event.stopPropagation()} initial={{ opacity: 0, scale: 0.95, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <h2>{editing ? t(`Sửa ${editing.name}`, `Edit ${editing.name}`) : t("Tạo bot", "Create bot")}</h2>
        {live ? null : (
          <p className="hagi-bots-note" style={{ margin: 0 }}>
            {t("Dữ liệu giả — lưu vào bộ nhớ, mất khi tải lại trang.", "Mock data — kept in memory, lost on reload.")}
          </p>
        )}
        <div className="hagi-bots-editor__row">
          <label>
            {t("Tên bot", "Bot name")}
            <input type="text" autoFocus value={draft.name} maxLength={120} placeholder="Research bot" onChange={(event) => set({ name: event.target.value })} />
          </label>
          <label>
            {t("Vai trò", "Role")}
            <input type="text" value={draft.role} maxLength={80} placeholder="Assistant" onChange={(event) => set({ role: event.target.value })} />
          </label>
        </div>
        <div className="hagi-bots-editor__row">
          <label>
            {t("Màu avatar", "Avatar colour")}
            <span className="hagi-bots-editor__swatches">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="hagi-bots-swatch"
                  style={{ background: color }}
                  aria-pressed={draft.color === color}
                  aria-label={t(`Màu ${color}`, `Colour ${color}`)}
                  onClick={() => set({ color })}
                />
              ))}
            </span>
          </label>
          <label>
            {t("Hình dáng", "Shape")}
            <select value={draft.shape} onChange={(event) => set({ shape: event.target.value as MockBot["shape"] })}>
              {SHAPES.map((shape) => (
                <option key={shape.id} value={shape.id}>
                  {t(shape.vi, shape.en)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          SOUL.md
          <textarea rows={4} value={draft.soul} placeholder={t("# SOUL\nBot này làm gì, nói năng ra sao…", "# SOUL\nWhat this bot does and how it talks…")} onChange={(event) => set({ soul: event.target.value })} />
        </label>
        <label>
          MEMORY.md · {draft.memory.length}/3000
          <textarea rows={3} value={draft.memory} placeholder={t("- Một dòng = một sự thật bot cần nhớ", "- One line = one fact the bot should remember")} onChange={(event) => set({ memory: event.target.value })} />
        </label>
        <label>
          PLAYBOOK.md · {t("kinh nghiệm/quy trình bot tự tích luỹ", "lessons and routines the bot builds up")}
          <textarea rows={3} value={draft.playbook} placeholder={t("- Quy trình và bài học tái dùng được", "- Reusable routines and lessons")} onChange={(event) => set({ playbook: event.target.value })} />
        </label>
        {error ? <p role="alert" style={{ margin: 0, color: "var(--destructive)", fontSize: 12 }}>{error}</p> : null}
        <div className="hagi-bots-editor__foot">
          <button type="button" className="hagi-bots-btn" onClick={closeEditor}>
            {t("Huỷ", "Cancel")}
          </button>
          <button type="button" className="hagi-bots-btn hagi-bots-btn--primary" disabled={busy} onClick={submit}>
            {t("Lưu", "Save")}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
