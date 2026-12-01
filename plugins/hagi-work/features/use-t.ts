// Chữ giao diện theo cài đặt `language`. Tách khỏi i18n.ts vì file đó server cũng dùng (không import được /app).
import { useSettings } from "@get-bb/plugin-sdk/app";
import { pick, toLang } from "../i18n";

/** t(vi, en) → chữ theo tiếng đang chọn; đổi cài đặt là giao diện đổi ngay. */
export function useT() {
  const lang = toLang(useSettings().values?.language);
  return (vi: string, en: string) => pick(lang, { vi, en });
}
