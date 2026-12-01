// GENERATED bởi scripts/kit.mjs từ design/kits/hagi-amber-v1.json. Không sửa tay.
export const kitName = "hagi-amber-v1";
export const hues = ["blue","sky","cyan","teal","green","lime","amber","orange","red","pink","fuchsia","violet","indigo","gray"] as const;
export type Hue = (typeof hues)[number];
export const nameHues: readonly Hue[] = ["blue","violet","pink","teal","indigo","orange","cyan","green"];
export const stripe: Partial<Record<string, string>> = {"default":"pink","pink":"violet","violet":"blue","blue":"cyan","green":"lime","amber":"orange"};
/** Màu CSS của một hue: solid (mảng, thanh, icon) · text (chữ màu) · soft (nền nhạt) · line (viền màu). */
export function hue(name: Hue, use: "solid" | "text" | "soft" | "line" = "solid"): string {
  if (use === "text") return `var(--hagi-hue-${name}-text)`;
  if (use === "solid") return `var(--hagi-hue-${name})`;
  return `color-mix(in srgb, var(--hagi-hue-${name}) var(--hagi-tint-${use}), transparent)`;
}
/** Một màu cố định theo tên (dự án, repo): cùng tên cùng màu ở mọi plugin. Thuật toán giống kit paseo-hagi. */
export function hueFor(key: string): Hue {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return nameHues[(h >>> 0) % nameHues.length]!;
}
