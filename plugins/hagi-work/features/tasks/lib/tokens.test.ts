import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTokens, tokenFor } from "./tokens.ts";

test("parseTokens đọc owner=token, xuống dòng hoặc dấu chấm phẩy, owner không phân biệt hoa thường", () => {
  const m = parseTokens("Prj88-Hub=aaa\nsidon-vu = bbb;  bad line ;=x; owner=");
  assert.equal(m.get("prj88-hub"), "aaa");
  assert.equal(m.get("sidon-vu"), "bbb");
  assert.equal(m.size, 2);
});

test("tokenFor chọn token theo owner của repo, null khi owner chưa khai", () => {
  const m = parseTokens("prj88-hub=aaa");
  assert.equal(tokenFor(m, "prj88-hub/santaikhoan"), "aaa");
  assert.equal(tokenFor(m, "other/repo"), null);
  assert.equal(tokenFor(m, null), null);
});
