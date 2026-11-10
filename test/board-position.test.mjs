import assert from "node:assert/strict";
import { test } from "./spec-runner.mjs";
import { resolveInsertion, resolveTaskPosition } from "../src/features/board/utils/position.ts";
import { taskDropInsertion } from "../src/features/board/utils/reorder.ts";

test("position prefers a surviving anchor before falling back to a clamped index", () => {
  const ids = ["a", "b", "c"];
  assert.equal(resolveInsertion(ids, { position: 0, beforeId: "c", afterId: "a" }), 2);
  assert.equal(resolveInsertion(ids, { position: 0, beforeId: "missing", afterId: "a" }), 1);
  assert.equal(resolveInsertion(ids, { position: 99 }), 3);
  assert.equal(resolveInsertion(ids, { position: -1 }), 0);
  assert.deepEqual(ids, ["a", "b", "c"]);
});

test("drop on an empty column starts at zero and obsolete or unchanged targets are ignored", () => {
  const board = { taskIdsByColumn: { source: ["a"], empty: [] }, tasks: { entities: { a: {} } } };
  assert.deepEqual(taskDropInsertion(board, "a", "empty"), { position: 0, beforeId: undefined, afterId: undefined });
  assert.equal(taskDropInsertion(board, "a", "empty", "missing"), undefined);
  assert.equal(taskDropInsertion(board, "a", "source", "a"), undefined);
  assert.equal(taskDropInsertion(board, "a", "source"), undefined);
  assert.equal(resolveTaskPosition(board, { kind: "task", taskId: "a", destinationColumnId: "source", position: 5 }), 0);
});
