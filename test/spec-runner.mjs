const runner = process.env.VITEST
  ? await import("./vitest/adapter.mjs")
  : await import("node:test");

export const { test, before, after } = runner;
