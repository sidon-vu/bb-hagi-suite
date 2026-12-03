import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { createIssue, GithubError } from "./github.ts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("createIssue: POST đúng địa chỉ, trả số và url", async () => {
  let seen: { url: string; init: RequestInit } | null = null;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen = { url, init };
    return new Response(JSON.stringify({ number: 9, html_url: "https://github.com/o/r/issues/9" }), { status: 201 });
  }) as typeof fetch;
  assert.deepEqual(await createIssue("o/r", "SECRET", "T", "B"), { number: 9, url: "https://github.com/o/r/issues/9" });
  assert.equal(seen!.url, "https://api.github.com/repos/o/r/issues");
  assert.equal(seen!.init.method, "POST");
  assert.equal(JSON.parse(String(seen!.init.body)).title, "T");
});

test("createIssue: lỗi HTTP ném GithubError có status, thông báo không chứa token", async () => {
  globalThis.fetch = (async () => new Response("{}", { status: 403 })) as typeof fetch;
  await assert.rejects(createIssue("o/r", "SECRET", "T", "B"), (e: unknown) => e instanceof GithubError && e.status === 403 && !e.message.includes("SECRET"));
});
