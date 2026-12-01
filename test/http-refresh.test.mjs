import assert from "node:assert/strict";
import { test } from "./spec-runner.mjs";
import { loadSource } from "./kanban-fixture.mjs";

test("a delayed unauthorized response reuses a refresh that already completed", async (t) => {
  const load = await loadSource(t);
  const { api } = await load("lib/http.ts");
  const fetchBefore = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchBefore; });
  let release;
  const delayed = new Promise((resolve) => { release = resolve; });
  const visits = new Map();
  globalThis.fetch = async (url) => {
    const { pathname } = new URL(url, "http://localhost");
    const count = (visits.get(pathname) ?? 0) + 1;
    visits.set(pathname, count);
    if (pathname.endsWith("/auth/refresh")) return new Response(null, { status: 204 });
    if (count > 1) return Response.json({ ok: true });
    if (pathname.endsWith("/late")) await delayed;
    return Response.json({ message: "Expired" }, { status: 401 });
  };

  const late = api("/late");
  try {
    assert.deepEqual(await api("/immediate"), { ok: true });
  } finally {
    release();
  }
  assert.deepEqual(await late, { ok: true });
  assert.equal([...visits].filter(([path]) => path.endsWith("/auth/refresh"))[0][1], 1);
});
