import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { languageSetting, pick, toLang } from "./i18n";
import { rpcContract } from "./features/prompt-optimizer/contract";
import { listMagpieModels, optimizePrompt, PromptError } from "./features/prompt-optimizer/pi";
import { PROMPT_STYLES, type PromptStyle } from "./features/prompt-optimizer/schema";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Thêm vào đây rồi ghi vào catalog/hagi-ledger.md.
  // Ngôn ngữ khai báo trước mọi công tắc.
  const language = bb.settings.define(languageSetting);
  const lang = toLang((await language.get()).language);

  // Tính năng: tối ưu prompt bằng Pi SDK (nút đũa phép ở hagi-chat gọi RPC này).
  const optimizer = bb.settings.define({
    promptOptimizer: {
      type: "boolean",
      label: pick(lang, { vi: "Tối ưu prompt bằng Pi", en: "Optimize prompts with Pi" }),
      description: pick(lang, {
        vi: "Bật nút đũa phép trong khung chat. Tắt thì không hiện và không gọi gì.",
        en: "Shows the magic-wand button in the chat composer. Off: nothing is shown or called.",
      }),
      default: false,
    },
    magpieUrl: {
      type: "string",
      label: pick(lang, { vi: "Địa chỉ Magpie", en: "Magpie address" }),
      description: pick(lang, {
        vi: "Ví dụ http://<ip-tailnet>:3425. Không kèm /v1.",
        en: "For example http://<tailnet-ip>:3425. Without /v1.",
      }),
      default: "",
    },
    magpieKey: {
      type: "string",
      secret: true,
      label: pick(lang, { vi: "Khoá Magpie", en: "Magpie key" }),
      description: pick(lang, {
        vi: "Lưu kín trên máy chủ BB, không hiện lại.",
        en: "Stored securely on the BB server, never shown again.",
      }),
    },
    optimizerModel: {
      type: "string",
      label: pick(lang, { vi: "Model tối ưu prompt", en: "Prompt optimizer model" }),
      description: pick(lang, {
        vi: "Id model có trong Magpie, ví dụ tên model trong /v1/models. Kiểm tra khi chạy.",
        en: "A model id from Magpie's /v1/models. Checked when it runs.",
      }),
      default: "",
    },
    optimizerStyle: {
      type: "select",
      label: pick(lang, { vi: "Kiểu tối ưu prompt", en: "Prompt rewrite style" }),
      description: pick(lang, {
        vi: "Kiểu viết lại mặc định. Nút đũa phép ở hagi-chat có ô chọn riêng và nhớ lựa chọn cuối.",
        en: "Default rewrite style. The wand in hagi-chat has its own picker and remembers the last choice.",
      }),
      options: [...PROMPT_STYLES],
      experimental_optionLabels: {
        clear: pick(lang, { vi: "Rõ ràng, có cấu trúc", en: "Clear, structured" }),
        short: pick(lang, { vi: "Ngắn gọn", en: "Short" }),
        detailed: pick(lang, { vi: "Chi tiết, có tiêu chí kiểm tra", en: "Detailed, with acceptance criteria" }),
        fix: pick(lang, { vi: "Chỉ sửa chính tả và ngữ pháp", en: "Fix spelling and grammar only" }),
      },
      default: "clear",
    },
  });

  // Giá trị lưu có thể lạ (sửa tay): rơi về kiểu mặc định.
  const styleOf = (s: string | undefined): PromptStyle => (PROMPT_STYLES as readonly string[]).includes(s ?? "") ? (s as PromptStyle) : "clear";

  const messages = {
    off: pick(lang, { vi: "Tính năng tối ưu prompt đang tắt.", en: "Prompt optimizer is off." }),
    "no-url": pick(lang, { vi: "Chưa điền địa chỉ Magpie.", en: "Magpie address is not set." }),
    "no-key": pick(lang, { vi: "Chưa nhập khoá Magpie.", en: "Magpie key is not set." }),
    "no-model": pick(lang, {
      vi: "Chưa chọn model tối ưu prompt, hoặc model đó không có trong Magpie.",
      en: "Prompt optimizer model is not set, or Magpie does not list it.",
    }),
    empty: pick(lang, { vi: "Pi không trả về prompt nào.", en: "Pi returned no prompt." }),
    "list-failed": pick(lang, {
      vi: "Không lấy được danh sách model từ Magpie. Kiểm tra địa chỉ và khoá.",
      en: "Could not load the model list from Magpie. Check the address and key.",
    }),
  };

  // Lỗi đã biết thì báo đúng chữ; lỗi lạ thì ghi log (không có khoá) rồi báo chung.
  const fail = (error: unknown): never => {
    if (error instanceof PromptError) throw new Error(messages[error.code]);
    bb.log.warn(`magpie: ${error instanceof Error ? error.message : String(error)}`);
    throw new Error(messages["list-failed"]);
  };
  const cfgOf = (v: { magpieUrl?: string; magpieKey?: string; optimizerModel?: string }) => ({
    url: v.magpieUrl ?? "",
    key: v.magpieKey ?? "",
    model: v.optimizerModel ?? "",
  });

  bb.rpc.register(rpcContract, {
    ledger_status: async () => {
      const v = await optimizer.get();
      return { enabled: v.promptOptimizer, style: styleOf(v.optimizerStyle) };
    },
    ledger_optimize_prompt: async ({ prompt, style }, ctx) => {
      const v = await optimizer.get();
      if (!v.promptOptimizer) throw new Error(messages.off);
      try {
        const text = await optimizePrompt(
          bb.storage.experimental_directory(),
          cfgOf(v),
          prompt,
          ctx.experimental_signal,
          style ?? styleOf(v.optimizerStyle),
        );
        return { text };
      } catch (error) {
        if (error instanceof PromptError) throw new Error(messages[error.code]);
        throw error;
      }
    },
    ledger_list_models: async (_input, ctx) => {
      const v = await optimizer.get();
      if (!v.promptOptimizer) throw new Error(messages.off);
      try {
        return { models: await listMagpieModels(cfgOf(v), ctx.experimental_signal) };
      } catch (error) {
        return fail(error);
      }
    },
    // Ghi model đã chọn vào cài đặt. Chọn từ danh sách Magpie, nên không kiểm tra lại ở đây.
    ledger_set_optimizer_model: async ({ model }) => {
      await optimizer.experimental_set({ optimizerModel: model });
      return { model };
    },
    // Nút đũa phép gọi khi người dùng đổi kiểu trong ô chọn, để lần sau nhớ.
    ledger_set_optimizer_style: async ({ style }) => {
      await optimizer.experimental_set({ optimizerStyle: style });
      return { style };
    },
  });
}
