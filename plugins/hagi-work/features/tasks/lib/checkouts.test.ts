// Chạy: node --test features/tasks/lib/checkouts.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupEntries, overrideKey, parseOverrides } from "./checkouts.ts";

test("cài đặt tay: nhận owner/repo hoặc URL, bỏ dòng sai", () => {
  const m = parseOverrides("SanTaiKhoan @ mmo = prj88-hub/santaikhoan-web; Khác @ vhagi = https://github.com/o/r.git; hỏng; A @ B = không-phải-repo");
  assert.equal(m.get(overrideKey("SanTaiKhoan", "mmo")), "prj88-hub/santaikhoan-web");
  assert.equal(m.get(overrideKey("khác", "VHAGI")), "o/r");
  assert.equal(m.size, 2);
  assert.equal(parseOverrides(undefined).size, 0);
});

test("máy cùng repo gom một lựa chọn; repo khác tách lựa chọn; project không có folder vẫn hiện", () => {
  const entries = groupEntries([
    { projectId: "p1", projectName: "SanTaiKhoan", machine: "vhagi", repo: "prj88-hub/santaikhoan" },
    { projectId: "p1", projectName: "SanTaiKhoan", machine: "mmo", repo: "prj88-hub/santaikhoan" },
    { projectId: "p1", projectName: "SanTaiKhoan", machine: "natbox", repo: "prj88-hub/santaikhoan-web" },
    { projectId: "p2", projectName: "Trống", machine: null, repo: null },
  ]);
  assert.deepEqual(entries.map((e) => [e.id, e.machines]), [
    ["p1|prj88-hub/santaikhoan", ["vhagi", "mmo"]],
    ["p1|prj88-hub/santaikhoan-web", ["natbox"]],
    ["p2|", []],
  ]);
});
