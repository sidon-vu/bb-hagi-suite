// Lấy owner/repo GitHub từ Git remote của project BB. Không phải GitHub hoặc không đúng dạng thì null.
// shortcut: không nhận đường dẫn kiểu /owner/repo/tree/main, upgrade khi có project dùng dạng đó.
export function githubRepoOf(url: string | null): string | null {
  if (!url) return null;
  const m = url.trim().match(/github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m ? `${m[1]}/${m[2]}` : null;
}
