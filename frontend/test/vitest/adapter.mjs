import { afterAll, beforeAll, test as vitestTest, vi } from "vitest";

export const before = beforeAll;
export const after = afterAll;

export function test(name, run) {
  return vitestTest(name, async ({ onTestFinished }) => {
    onTestFinished(() => vi.restoreAllMocks());
    return run({
      after: onTestFinished,
      mock: {
        method(object, key, implementation) {
          const spy = vi.spyOn(object, key).mockImplementation(implementation);
          return { mock: { get calls() { return spy.mock.calls.map((args) => ({ arguments: args })); } } };
        },
      },
    });
  });
}
