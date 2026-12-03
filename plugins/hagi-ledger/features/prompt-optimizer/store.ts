import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { optimizerSettings, type OptimizerSettings } from "./schema";

// Cài đặt tối ưu prompt do form riêng của Ledger lưu (BB không vẽ ô nào cho các mục này).
// Chữ thường: bb.storage.kv. Khoá Magpie: file riêng quyền 0600, không bao giờ gửi về trang.

const KV_KEY = "optimizer";
const DEFAULTS: OptimizerSettings = { enabled: false, url: "", model: "", style: "ambitious", language: "vi" };

export function createStore(bb: BbPluginApi) {
  const keyFile = () => join(bb.storage.experimental_directory(), "magpie.key");

  async function read(): Promise<OptimizerSettings> {
    const stored = await bb.storage.kv.get<unknown>(KV_KEY);
    // Giá trị lưu hỏng hoặc kiểu cũ đã bỏ: từng trường rơi về mặc định.
    const merged = { ...DEFAULTS, ...(typeof stored === "object" && stored ? stored : {}) };
    const parsed = optimizerSettings.safeParse(merged);
    return parsed.success ? parsed.data : DEFAULTS;
  }

  async function write(patch: Partial<OptimizerSettings>): Promise<OptimizerSettings> {
    const next = optimizerSettings.parse({ ...(await read()), ...patch });
    await bb.storage.kv.set(KV_KEY, next);
    return next;
  }

  async function readKey(): Promise<string> {
    try {
      return (await readFile(keyFile(), "utf8")).trim();
    } catch {
      return "";
    }
  }

  // Chuỗi rỗng = xoá khoá.
  async function writeKey(key: string): Promise<void> {
    const value = key.trim();
    if (!value) return void (await rm(keyFile(), { force: true }));
    await mkdir(bb.storage.experimental_directory(), { recursive: true, mode: 0o700 });
    await writeFile(keyFile(), value, { mode: 0o600 });
    await chmod(keyFile(), 0o600);
  }

  return { read, write, readKey, writeKey };
}
