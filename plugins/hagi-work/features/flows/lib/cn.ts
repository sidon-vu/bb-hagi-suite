// shortcut: nối class, không gộp class xung đột như tailwind-merge; nâng cấp khi có chỗ cần ghi đè class.
export const cn = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(" ");
