// Chạy: node --test features/tasks/lib/repo.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { githubRepoOf } from "./repo.ts";

test("lấy owner/repo từ các dạng URL GitHub", () => {
  assert.equal(githubRepoOf("https://github.com/prj88-hub/santaikhoan"), "prj88-hub/santaikhoan");
  assert.equal(githubRepoOf("https://github.com/sidon-vu/bb-hagi-suite.git"), "sidon-vu/bb-hagi-suite");
  assert.equal(githubRepoOf("git@github.com:sidon-vu/bb-hagi-suite.git"), "sidon-vu/bb-hagi-suite");
  assert.equal(githubRepoOf("  https://github.com/o/r/  "), "o/r");
});

test("không phải GitHub hoặc không có remote → null", () => {
  assert.equal(githubRepoOf(null), null);
  assert.equal(githubRepoOf("https://gitlab.com/o/r.git"), null);
  assert.equal(githubRepoOf("D:\\DEV\\bb-workbench"), null);
});
