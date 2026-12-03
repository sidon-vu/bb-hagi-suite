// Bảng BB Tasks tự tạo cho project BB: prefix lấy từ cài đặt, nếu không có thì sinh từ tên project.
// Prefix của BB Tasks: chữ in hoa và số, bắt đầu bằng chữ, tối đa 10 ký tự (theo `bb tasks project create --help`).
export const PREFIX_RE = /^[A-Z][A-Z0-9]{0,9}$/;

/**
 * Cài đặt tay, mỗi cặp cách nhau bằng `;`: `SanTaiKhoan=STK`. Khoá là tên project (không phân biệt hoa thường).
 * Prefix sai định dạng bị bỏ qua (khi đó dùng prefix sinh từ tên).
 */
export function parsePrefixes(text: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (text ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim().toLowerCase();
    const prefix = part.slice(eq + 1).trim().toUpperCase();
    if (name && PREFIX_RE.test(prefix)) out.set(name, prefix);
  }
  return out;
}

/**
 * Sinh prefix từ tên: tách từ theo chữ hoa (`SanTaiKhoan` → San Tai Khoan) rồi lấy chữ đầu → `STK`.
 * Tên một từ (`santaikhoan`) thì lấy 3 chữ đầu → `SAN`. Không có chữ cái ASCII nào thì trả về null.
 */
export function defaultPrefix(name: string): string | null {
  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!words.length) return null;
  const initials = words.map((w) => w[0]).join("").toUpperCase();
  const candidate = (words.length > 1 ? initials : words[0].toUpperCase().slice(0, 3)).slice(0, 10);
  const letters = /^[A-Z]/.test(candidate) ? candidate : null;
  return letters && PREFIX_RE.test(letters) ? letters : null;
}

/** Prefix dùng cho project: ưu tiên cài đặt tay, rồi tới prefix sinh từ tên. */
export function prefixFor(name: string, custom: Map<string, string>): string | null {
  return custom.get(name.trim().toLowerCase()) ?? defaultPrefix(name);
}
