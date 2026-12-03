import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultPrefix, parsePrefixes, prefixFor } from "./tracker.ts";

test("parsePrefixes đọc cặp tên=prefix, bỏ cặp prefix sai định dạng", () => {
  const m = parsePrefixes("SanTaiKhoan = stk; quá-dài=ABCDEFGHIJK; so=1AB; ; =ABC");
  assert.equal(m.get("santaikhoan"), "STK");
  assert.equal(m.size, 1);
  assert.equal(parsePrefixes(undefined).size, 0);
});

test("defaultPrefix: nhiều từ lấy chữ đầu, một từ lấy 3 chữ đầu, không có chữ thì null", () => {
  assert.equal(defaultPrefix("SanTaiKhoan"), "STK");
  assert.equal(defaultPrefix("santaikhoan"), "SAN");
  assert.equal(defaultPrefix("Ops Team 2"), "OT2");
  assert.equal(defaultPrefix("123"), null);
});

test("prefixFor ưu tiên cài đặt tay, rồi tới prefix sinh từ tên", () => {
  const custom = parsePrefixes("SanTaiKhoan=STK");
  assert.equal(prefixFor(" SanTaiKhoan ", custom), "STK");
  assert.equal(prefixFor("Webhagi", custom), "WEB");
});
