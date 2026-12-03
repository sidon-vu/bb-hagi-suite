import { test } from "node:test";
import assert from "node:assert/strict";
import { tokenFor, tokenMap } from "./tokens.ts";

test("tokenMap bỏ cặp thiếu owner hoặc token, owner không phân biệt hoa thường", () => {
  const m = tokenMap([
    { owner: " Prj88-Hub ", token: " aaa " },
    { owner: "sidon-vu", token: "" },
    { owner: "", token: "ccc" },
    { owner: undefined, token: undefined },
  ]);
  assert.equal(m.get("prj88-hub"), "aaa");
  assert.equal(m.size, 1);
});

test("tokenFor chọn token theo owner của repo, null khi owner chưa khai", () => {
  const m = tokenMap([{ owner: "prj88-hub", token: "aaa" }]);
  assert.equal(tokenFor(m, "prj88-hub/santaikhoan"), "aaa");
  assert.equal(tokenFor(m, "other/repo"), null);
  assert.equal(tokenFor(m, null), null);
});
