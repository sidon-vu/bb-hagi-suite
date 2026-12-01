import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { rpcContract } from "./features/hagi-contract";
import { createHbotStore } from "./features/bot-store";
import { legacyApply, legacyPreview } from "./features/import-legacy";
import { registerRuntime } from "./features/runtime";
import { registerMention } from "./features/mention";
import { registerCli } from "./features/cli";
import { languageSetting, pick, toLang, type Lang, type Text } from "./i18n";

const CHANGED = "hagi-bots-changed"; // channel riêng — bots-sidebar dùng project-bots-changed

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Ghi vào catalog/hagi-bots.md.
  // Lưu ý: slot navPanel đăng ký tĩnh nên mục "Bots" vẫn hiện trong điều hướng khi tắt;
  // công tắc chỉ điều khiển nội dung bên trong trang.
  // Ngôn ngữ khai báo trước; tên công tắc theo tiếng lúc nạp (đổi tiếng → reload).
  const langSettings = bb.settings.define(languageSetting);
  let lang: Lang = toLang((await langSettings.get()).language);
  langSettings.onChange((next) => { lang = toLang(next.language); });
  const p = (text: Text) => pick(lang, text);
  const settings = bb.settings.define({
    botsPanel: {
      type: "boolean",
      label: p({ vi: "Trang Bots", en: "Bots page" }),
      description: p({
        vi: "Mục Bots trong thanh điều hướng mở trang riêng: danh sách bot + hội thoại của bot. Bản vỏ UI — dữ liệu giả, chưa có tính năng thật.",
        en: "The Bots entry in the navigation opens its own page: the bot list and each bot's conversations. UI shell — mock data, no real features yet.",
      }),
      default: false,
    },
    attentionDock: {
      type: "boolean",
      label: p({ vi: "Thẻ báo chờ duyệt", en: "Approval dock" }),
      description: p({
        vi: "Thẻ nổi góc màn hình khi có bot chờ duyệt — avatar + tên bot + việc đang chờ; bấm để tới chỗ duyệt. Cần bật cùng Trang Bots.",
        en: "A floating card in the corner when a bot waits for approval — avatar, bot name and what it waits on; click to go there. Needs the Bots page on.",
      }),
      default: false,
    },
    osNotify: {
      type: "boolean",
      label: p({ vi: "Thông báo hệ điều hành", en: "System notifications" }),
      description: p({
        vi: "Bắn toast hệ điều hành khi có bot chờ duyệt — hiện cả khi cửa sổ BB thu nhỏ (tab phải còn sống); bấm toast để quay lại BB tới chỗ duyệt. Cần bật cùng Trang Bots.",
        en: "A system toast when a bot waits for approval — shows even with BB minimised (the tab must stay open); click it to return to the approval. Needs the Bots page on.",
      }),
      default: false,
    },
    botsBackend: {
      type: "boolean",
      label: p({ vi: "Backend bots (thật)", en: "Bots backend (real)" }),
      description: p({
        vi: "Store SQLite + RPC của hagi-bots (hb_*). Chỉ dữ liệu riêng — chưa hook/claim thread nên vẫn an toàn chạy cùng Bots Sidebar.",
        en: "SQLite store + RPC for hagi-bots (hb_*). Own data only — no thread hooks or claims, so it is safe next to Bots Sidebar.",
      }),
      default: false,
    },
    botsRuntime: {
      type: "boolean",
      label: p({ vi: "Runtime bots (thật)", en: "Bots runtime (real)" }),
      description: p({
        vi: "Inject SOUL/MEMORY/PLAYBOOK vào agent + tool hbot_read_state/hbot_update_state + thread con kế thừa bot. CHỈ bật sau khi đã TẮT plugin bots-sidebar (bật đôi = agent nhận 2 bộ instructions/tool). Cần bật Backend bots.",
        en: "Injects SOUL/MEMORY/PLAYBOOK into the agent + tools hbot_read_state/hbot_update_state + child threads inherit the bot. ONLY turn on after turning OFF the bots-sidebar plugin (both on = the agent gets two sets of instructions/tools). Needs Bots backend on.",
      }),
      default: false,
    },
  });

  const store = createHbotStore(bb, () => lang);
  const publish = () => bb.realtime.publish(CHANGED, { updatedAt: Date.now() });
  // agents.configure là đồng bộ nên cache công tắc; onChange giữ cho cache đúng.
  let runtimeOn = false;
  void settings.get().then((value) => { runtimeOn = value.botsRuntime === true && value.botsBackend === true; });
  settings.onChange((next) => { runtimeOn = next.botsRuntime === true && next.botsBackend === true; });
  const runtime = registerRuntime(bb, store, () => runtimeOn, publish);
  registerMention(bb, store, () => runtimeOn);
  registerCli(bb, store, () => runtimeOn, () => lang);
  const backendOn = async () => {
    if ((await settings.get()).botsBackend !== true) throw new Error(p({ vi: "Backend hagi-bots đang tắt — bật trong cài đặt plugin", en: "The hagi-bots backend is off — turn it on in the plugin settings" }));
  };

  bb.rpc.register(rpcContract, {
    hb_bots_list: async () => {
      await backendOn();
      const projects = await bb.sdk.projects.list({ includePersonal: true });
      const owners = store.legacyExtra<{ projectId: string; botId: string }[]>("legacy:project-owners") ?? [];
      const bots = store.list().map((bot) => {
        const linked = store.legacyExtra<{ linkedProjectIds?: string[] }>(bot.id)?.linkedProjectIds ?? [];
        return {
          ...bot,
          projects: linked.map((pid) => ({
            id: pid,
            name: projects.find((project) => project.id === pid)?.name ?? pid,
            role: owners.some((owner) => owner.botId === bot.id && owner.projectId === pid) ? ("owner" as const) : ("member" as const),
          })),
        };
      });
      return { bots, threadBindings: store.bindings(), userMd: store.userMd() };
    },
    hb_bot_get: async ({ botId }) => {
      await backendOn();
      return { bot: store.require(botId), threadIds: store.threadsOf(botId) };
    },
    hb_bot_create: async (input) => {
      await backendOn();
      const bot = store.create({ soul: "", memory: "", playbook: "", ...input });
      publish();
      return bot;
    },
    hb_bot_update: async ({ botId, expectedUpdatedAt, ...fields }) => {
      await backendOn();
      const bot = store.update(botId, expectedUpdatedAt, fields);
      publish();
      return bot;
    },
    hb_bot_delete: async ({ botId }) => {
      await backendOn();
      store.remove(botId);
      publish();
      return { ok: true as const };
    },
    hb_thread_bind: async ({ threadId, botId }) => {
      await backendOn();
      store.bind(threadId, botId);
      publish();
      return { ok: true as const };
    },
    hb_thread_unbind: async ({ threadId }) => {
      await backendOn();
      store.unbind(threadId);
      publish();
      return { ok: true as const };
    },
    hb_compose_expect: async ({ botId, projectId }) => {
      await backendOn();
      if (!runtimeOn) throw new Error(p({ vi: "Cần bật Runtime bots để tạo hội thoại thật", en: "Turn on Bots runtime to create real conversations" }));
      store.require(botId);
      const linked = store.legacyExtra<{ linkedProjectIds?: string[] }>(botId)?.linkedProjectIds ?? [];
      if (!linked.includes(projectId)) throw new Error(p({ vi: "Project này không thuộc bot", en: "This project does not belong to the bot" }));
      runtime.expectNewThread(botId, projectId);
      return { ok: true as const };
    },
    hb_conversation_create: async ({ botId, message, projectId, providerId, model }) => {
      await backendOn();
      if (!runtimeOn) throw new Error(p({ vi: "Cần bật Runtime bots để tạo hội thoại thật", en: "Turn on Bots runtime to create real conversations" }));
      const bot = store.require(botId);
      const linked = store.legacyExtra<{ linkedProjectIds?: string[] }>(botId)?.linkedProjectIds ?? [];
      const target = projectId ?? (linked.length === 1 ? linked[0] : undefined);
      if (!target) throw new Error(linked.length ? p({ vi: "Bot có nhiều project — chọn một project", en: "The bot has several projects — pick one" }) : p({ vi: "Bot chưa gắn project nào", en: "The bot has no project yet" }));
      if (!linked.includes(target)) throw new Error(p({ vi: "Project này không thuộc bot", en: "This project does not belong to the bot" }));
      const thread = await bb.sdk.threads.spawn({
        projectId: target,
        environment: { type: "project-default" },
        pluginMetadata: { hagiBotId: bot.id },
        prompt: message,
        ...(providerId ? { providerId } : {}),
        ...(providerId && model ? { model } : {}),
      });
      store.bind(thread.id, bot.id);
      publish();
      return { threadId: thread.id };
    },
    hb_user_md_set: async ({ content }) => {
      await backendOn();
      store.setUserMd(content);
      publish();
      return { ok: true as const };
    },
    hb_episode_add: async ({ botId, threadId, text }) => {
      await backendOn();
      const episode = store.addEpisode(botId, threadId ?? null, text);
      publish();
      return episode;
    },
    hb_episodes_list: async ({ botId }) => {
      await backendOn();
      return { episodes: store.episodes(botId) };
    },
    hb_import_preview: async () => {
      await backendOn();
      const scan = legacyPreview(bb, store, lang);
      return {
        found: scan.found,
        error: scan.error,
        bots: scan.bots.map((bot) => ({
          id: bot.id,
          name: bot.name,
          role: bot.role,
          color: bot.color,
          shape: bot.shape,
          soulChars: bot.soul.length,
          memoryChars: bot.memory.length,
          threadCount: bot.threadCount,
          issues: bot.issues,
          already: bot.already,
        })),
        bindingCount: scan.bindingCount,
        sectionCount: scan.sectionCount,
        ownerCount: scan.ownerCount,
      };
    },
    hb_import_apply: async () => {
      await backendOn();
      const result = legacyApply(bb, store, lang);
      publish();
      return result;
    },
  });
}
