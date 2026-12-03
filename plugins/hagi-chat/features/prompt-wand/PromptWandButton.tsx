import {
  experimental_useRpcMutation,
  experimental_useRpcQuery,
  useComposer,
  useSettings,
} from "@get-bb/plugin-sdk/app";
import { useState } from "react";
import { pick, toLang, type Text } from "../../i18n";
import { ledgerMethods, PROMPT_MAX } from "./schema";

// Nút đũa phép trong ô nhập: viết lại chữ trong ô bằng hagi-ledger. Không gửi, chỉ thay chữ khi bấm.
// Chỉ hiện khi công tắc "Tối ưu prompt bằng Pi" của hagi-ledger đang bật.

const t = {
  title: { vi: "Tối ưu prompt bằng Pi", en: "Optimize prompt with Pi" } as Text,
  busy: { vi: "Đang viết lại…", en: "Rewriting…" } as Text,
  mentions: {
    vi: "Chưa dùng được với @-mention. Xoá mention trước.",
    en: "Does not work with @-mentions yet. Remove them first.",
  } as Text,
  changed: {
    vi: "Bạn đã sửa chữ trong lúc chờ nên không thay. Bấm lại nếu muốn.",
    en: "You edited the text while it was rewritten, so nothing changed. Click again if you want.",
  } as Text,
  fail: { vi: "Không tối ưu được prompt.", en: "Could not optimize the prompt." } as Text,
};

const icon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 4V2" />
    <path d="M15 16v-2" />
    <path d="M8 9h2" />
    <path d="M20 9h2" />
    <path d="M17.8 11.8 19 13" />
    <path d="M15 9h.01" />
    <path d="M17.8 6.2 19 5" />
    <path d="m3 21 9-9" />
    <path d="M12.2 6.2 11 5" />
  </svg>
);

export function PromptWandButton() {
  const composer = useComposer();
  const lang = toLang(useSettings().values?.language);
  const [note, setNote] = useState<string | null>(null);
  const status = experimental_useRpcQuery({
    contract: ledgerMethods,
    pluginId: "hagi-ledger",
    method: "ledger_status",
    input: {},
  });
  const optimize = experimental_useRpcMutation({
    contract: ledgerMethods,
    pluginId: "hagi-ledger",
    method: "ledger_optimize_prompt",
  });

  // Tắt, chưa tải xong, hoặc chưa cài hagi-ledger: không hiện gì.
  if (status.data?.enabled !== true) return null;

  const hasMentions = composer.draft.mentions.length > 0;
  const disabled = optimize.isPending || composer.text.trim() === "" || hasMentions || composer.text.length > PROMPT_MAX;
  const label = pick(lang, optimize.isPending ? t.busy : t.title);

  const run = async () => {
    const original = composer.text;
    setNote(null);
    try {
      const { text } = await optimize.mutate({ prompt: original });
      let changed = false;
      // Nếu người dùng sửa chữ trong lúc chờ thì giữ nguyên bản của họ, không ghi đè.
      composer.replace((current) => {
        if (current.text !== original) {
          changed = true;
          return current;
        }
        return { text, mentions: [] };
      });
      if (changed) setNote(pick(lang, t.changed));
    } catch (error) {
      setNote(error instanceof Error && error.message ? error.message : pick(lang, t.fail));
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => void run()}
        aria-label={label}
        title={hasMentions ? pick(lang, t.mentions) : label}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
      >
        {icon}
      </button>
      {note && <span className="text-xs text-destructive">{note}</span>}
    </span>
  );
}
