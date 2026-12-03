import {
  experimental_useRpcMutation,
  experimental_useRpcQuery,
  useSettings,
} from "@get-bb/plugin-sdk/app";
import { useState } from "react";
import { pick, toLang, type Text } from "../../i18n";
import { promptOptimizerMethods } from "./schema";

// Mục cài đặt: danh sách model lấy từ Magpie, bấm để chọn. Chỉ đổi khi người dùng bấm, không tự đổi.

const t = {
  title: { vi: "Model tối ưu prompt", en: "Prompt optimizer model" } as Text,
  intro: {
    vi: "Bấm một model để dùng cho nút đũa phép. Plugin không tự đổi model.",
    en: "Click a model to use it for the magic-wand button. The plugin never changes it on its own.",
  } as Text,
  off: {
    vi: "Bật \"Tối ưu prompt bằng Pi\" ở trên để tải danh sách model.",
    en: "Turn on \"Optimize prompts with Pi\" above to load the model list.",
  } as Text,
  loading: { vi: "Đang tải danh sách model từ Magpie…", en: "Loading models from Magpie…" } as Text,
  empty: { vi: "Magpie chưa có model nào.", en: "Magpie lists no models." } as Text,
  reload: { vi: "Tải lại", en: "Reload" } as Text,
  current: { vi: "Đang dùng", en: "In use" } as Text,
  missing: {
    vi: "Model đang lưu không còn trong Magpie. Hãy chọn model khác.",
    en: "The saved model is no longer in Magpie. Pick another one.",
  } as Text,
  loadFail: {
    vi: "Không lấy được danh sách model từ Magpie.",
    en: "Could not load the model list from Magpie.",
  } as Text,
  saveFail: { vi: "Không lưu được model. Thử lại.", en: "Could not save the model. Try again." } as Text,
};

export function OptimizerModelSection() {
  const { values } = useSettings();
  const lang = toLang(values?.language);
  const on = values?.promptOptimizer === true;
  const saved = typeof values?.optimizerModel === "string" ? values.optimizerModel : "";
  // Sau khi bấm chọn thì hiện ngay model vừa chọn, không chờ cài đặt tải lại.
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? saved;

  const list = experimental_useRpcQuery({
    contract: promptOptimizerMethods,
    method: "ledger_list_models",
    input: {},
    enabled: on,
  });
  const setModel = experimental_useRpcMutation({
    contract: promptOptimizerMethods,
    method: "ledger_set_optimizer_model",
  });

  const models = list.data?.models ?? [];
  const missing = selected !== "" && list.data !== undefined && !models.includes(selected);

  const choose = async (model: string) => {
    try {
      const res = await setModel.mutate({ model });
      setPicked(res.model);
    } catch {
      // Lỗi hiện qua setModel.error bên dưới.
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="text-sm font-medium">{pick(lang, t.title)}</div>
        <div className="text-xs text-muted-foreground">{pick(lang, t.intro)}</div>
      </div>

      {!on ? (
        <div className="text-xs text-muted-foreground">{pick(lang, t.off)}</div>
      ) : list.isLoading ? (
        <div className="text-xs text-muted-foreground">{pick(lang, t.loading)}</div>
      ) : list.error ? (
        <div className="text-xs text-destructive">{list.error.message || pick(lang, t.loadFail)}</div>
      ) : models.length === 0 ? (
        <div className="text-xs text-muted-foreground">{pick(lang, t.empty)}</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {models.map((m) => (
            <button
              key={m}
              type="button"
              disabled={setModel.isPending}
              aria-pressed={m === selected}
              onClick={() => void choose(m)}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                m === selected ? "border-primary bg-primary/10" : "border-border hover:bg-muted"
              }`}
            >
              {m}
              {m === selected ? ` · ${pick(lang, t.current)}` : ""}
            </button>
          ))}
        </div>
      )}

      {on && missing && <div className="text-xs text-destructive">{pick(lang, t.missing)}</div>}
      {setModel.error && <div className="text-xs text-destructive">{pick(lang, t.saveFail)}</div>}

      {on && (
        <div>
          <button
            type="button"
            disabled={list.isFetching}
            onClick={() => void list.refetch()}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {pick(lang, t.reload)}
          </button>
        </div>
      )}
    </div>
  );
}
