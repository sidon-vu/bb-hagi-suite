import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { pick, type Lang } from "./i18n";
import { rpcContract } from "./features/prompt-optimizer/contract";
import { listMagpieModels, optimizePrompt, PromptError } from "./features/prompt-optimizer/pi";
import type { OptimizerSettings } from "./features/prompt-optimizer/schema";
import { createStore } from "./features/prompt-optimizer/store";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Mọi cài đặt của Ledger (kể cả ngôn ngữ) do form riêng (app.tsx) vẽ và lưu ở store.ts.
  // Không dùng bb.settings.define, nên BB không vẽ thêm ô nào. Đây là tính năng tối ưu prompt
  // bằng Pi SDK (nút đũa phép ở hagi-chat gọi RPC này), mặc định tắt.
  const store = createStore(bb);
  const withKey = async (v: OptimizerSettings) => ({ ...v, hasKey: (await store.readKey()) !== "" });

  // Đọc ngôn ngữ mỗi lần gọi để đổi ngôn ngữ có hiệu lực ngay, không cần reload plugin.
  const messagesFor = (lang: Lang) => ({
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
  });

  // Lỗi đã biết thì báo đúng chữ; lỗi lạ thì ghi log (không có khoá) rồi báo chung.
  const fail = (error: unknown, lang: Lang): never => {
    const messages = messagesFor(lang);
    if (error instanceof PromptError) throw new Error(messages[error.code]);
    bb.log.warn(`magpie: ${error instanceof Error ? error.message : String(error)}`);
    throw new Error(messages["list-failed"]);
  };
  const cfgOf = (v: OptimizerSettings, key: string) => ({ url: v.url, key, model: v.model });

  bb.rpc.register(rpcContract, {
    ledger_status: async () => {
      const v = await store.read();
      return { enabled: v.enabled, style: v.style };
    },
    ledger_get_settings: async () => withKey(await store.read()),
    // key: chuỗi rỗng xoá khoá, bỏ trống giữ nguyên.
    ledger_save_settings: async ({ key, ...patch }) => {
      if (key !== undefined) await store.writeKey(key);
      return withKey(await store.write(patch));
    },
    ledger_optimize_prompt: async ({ prompt, style }, ctx) => {
      const v = await store.read();
      const messages = messagesFor(v.language);
      if (!v.enabled) throw new Error(messages.off);
      try {
        const text = await optimizePrompt(
          bb.storage.experimental_directory(),
          cfgOf(v, await store.readKey()),
          prompt,
          ctx.experimental_signal,
          style ?? v.style,
        );
        return { text };
      } catch (error) {
        if (error instanceof PromptError) throw new Error(messages[error.code]);
        throw error;
      }
    },
    ledger_list_models: async (_input, ctx) => {
      const v = await store.read();
      if (!v.enabled) throw new Error(messagesFor(v.language).off);
      try {
        return { models: await listMagpieModels(cfgOf(v, await store.readKey()), ctx.experimental_signal) };
      } catch (error) {
        return fail(error, v.language);
      }
    },
    // Ghi model đã chọn. Chọn từ danh sách Magpie, nên không kiểm tra lại ở đây.
    ledger_set_optimizer_model: async ({ model }) => {
      await store.write({ model });
      return { model };
    },
    // Nút đũa phép gọi khi người dùng đổi kiểu trong ô chọn, để lần sau nhớ.
    ledger_set_optimizer_style: async ({ style }) => {
      await store.write({ style });
      return { style };
    },
  });
}
