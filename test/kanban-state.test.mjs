import assert from "node:assert/strict";
import { test } from "./spec-runner.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadSource, makeBoard, member, label } from "./kanban-fixture.mjs";

const { applyBoardMove, boardOrderReducer, emptyFilters, normalizeBoard, selectColumnOptions, selectFilteredColumns,
  selectListRows, selectProjectedBoard, taskDropInsertion } = await import("../src/features/board/store/kanban-entities.ts");
const { applyRealtimeTaskMove } = await import("../src/features/board/store/board-order.slice.ts");

test("legacy dividers do not become part of the board state", () => {
  const page = makeBoard();
  page.items[0].dividers = [{ id: "legacy", afterTaskId: "a" }];
  const board = normalizeBoard(page);
  assert.equal("dividers" in board.columns.entities.todo, false);
  assert.deepEqual(board.taskIdsByColumn.todo, ["a", "hidden", "b"]);
});

test("realtime moves patch a matching snapshot, tolerate duplicates and reject stale moves", () => {
  const board = normalizeBoard(makeBoard());
  const move = { taskId: "b", fromColumnId: "todo", toColumnId: "done", oldPosition: 2, newPosition: 0 };
  const updated = applyRealtimeTaskMove(board, move);
  assert.deepEqual(updated.taskIdsByColumn.done, ["b", "c"]);
  assert.deepEqual(updated.taskIdsByColumn.todo, ["a", "hidden"]);
  assert.equal(applyRealtimeTaskMove(updated, move), updated);
  assert.equal(applyRealtimeTaskMove(board, { ...move, oldPosition: 0 }), undefined);
  assert.equal(applyRealtimeTaskMove(board, { ...move, newPosition: 3 }), undefined);
  const reordered = applyRealtimeTaskMove(board, { taskId: "b", columnId: "todo", oldPosition: 2, newPosition: 0 });
  assert.deepEqual(reordered.taskIdsByColumn.todo, ["b", "a", "hidden"]);
});

test("reducer moves tasks between columns while preserving unaffected entities", () => {
  const initial = normalizeBoard(makeBoard());
  const next = boardOrderReducer(initial, applyBoardMove({
    move: { kind: "task", taskId: "b", destinationColumnId: "done", position: 0 },
  }));
  assert.deepEqual(next.taskIdsByColumn.todo, ["a", "hidden"]);
  assert.deepEqual(next.taskIdsByColumn.done, ["b", "c"]);
  assert.equal(next.tasks.entities.b.columnId, "done");
  assert.equal(next.tasks.entities.c.position, 1);
  assert.equal(next.tasks.entities.a, initial.tasks.entities.a);
  assert.equal(selectColumnOptions(next), selectColumnOptions(initial));
  assert.equal(initial.tasks.entities.b.columnId, "todo");
});

test("reducer changes task order using the full column when a card is hidden", () => {
  const board = makeBoard();
  board.items[0].tasks[0].taskNumber = 2;
  const initial = normalizeBoard(board);
  const insertion = taskDropInsertion(initial, "a", "todo", "b");
  assert.equal(insertion.position, 2);
  const next = boardOrderReducer(initial, applyBoardMove({
    move: { kind: "task", taskId: "a", destinationColumnId: "todo", ...insertion },
  }));
  assert.deepEqual(next.taskIdsByColumn.todo, ["hidden", "b", "a"]);
  assert.equal(next.tasks.entities.a.position, 2);
  assert.equal(next.tasks.entities.a.taskNumber, 2);
});

test("reducer reorders columns while preserving task entities", () => {
  const initial = normalizeBoard(makeBoard());
  const next = boardOrderReducer(initial, applyBoardMove({
    move: { kind: "column", columnId: "done", position: 0, beforeId: "todo" },
  }));
  assert.deepEqual(next.columns.ids, ["done", "todo"]);
  assert.equal(next.columns.entities.todo.position, 1);
  assert.equal(next.tasks, initial.tasks);
});

test("task drop uses the indicated edge and keeps hidden tasks in the saved order", () => {
  const board = normalizeBoard(makeBoard());
  assert.deepEqual(taskDropInsertion(board, "c", "todo", "b", "before"), {
    position: 2, beforeId: "b", afterId: "hidden",
  });
  assert.deepEqual(taskDropInsertion(board, "c", "todo", "b", "after"), {
    position: 3, beforeId: undefined, afterId: "b",
  });
  assert.deepEqual(taskDropInsertion(board, "hidden", "todo", "b", "after"), {
    position: 2, beforeId: undefined, afterId: "b",
  });
  assert.equal(taskDropInsertion(board, "hidden", "todo", "b", "before"), undefined);
});

test("board columns and list rows share memoized results for combined filters", () => {
  const initial = normalizeBoard(makeBoard());
  const filters = { ...emptyFilters, assignee: member.id, label: label.id, deadline: "overdue" };
  const now = Date.parse("2026-11-25T00:00:00.000Z");
  const columns = selectFilteredColumns(initial, filters, now);
  assert.equal(selectFilteredColumns(initial, filters, now), columns);
  assert.deepEqual(columns.map(({ tasks }) => tasks.map(({ id }) => id)), [["a", "b"], []]);
  assert.deepEqual(selectListRows(columns).map(({ task }) => task.id), ["a", "b"]);
});

test("task search matches names without Vietnamese accents and exact task references", () => {
  const page = makeBoard();
  page.items[0].tasks[0].taskNumber = 2;
  page.items[0].tasks[1].taskNumber = 20;
  const board = normalizeBoard(page);
  const matches = (search, filters = {}) =>
    selectListRows(selectFilteredColumns(board, { ...emptyFilters, ...filters, search }, 0))
      .map(({ task }) => task.id);

  assert.deepEqual(matches("  VIET TAI LIEU "), ["a"]);
  assert.deepEqual(matches("R-2"), ["a"]);
  assert.deepEqual(matches("r20"), ["hidden"]);
  assert.deepEqual(matches("r20", { assignee: member.id }), []);
});

test("the overdue filter excludes completed tasks and treats the exact deadline as on time", () => {
  const page = makeBoard();
  const [past, onTime, completed] = page.items[0].tasks;
  const now = Date.parse("2026-11-25T00:00:00Z");
  past.dueDate = "2026-11-24T23:59:59Z";
  onTime.dueDate = "2026-11-25T00:00:00Z";
  completed.dueDate = past.dueDate;
  completed.isCompleted = true;
  const result = selectFilteredColumns(normalizeBoard(page), { ...emptyFilters, deadline: "overdue" }, now);
  assert.deepEqual(selectListRows(result).map(({ task }) => task.id), [past.id]);
});

test("list renders only an initial window of a 500-task board", async (t) => {
  const load = await loadSource(t);
  const { default: KanbanList } = await load("features/list-view/components/KanbanList.tsx");
  const page = makeBoard();
  const [template] = page.items[0].tasks;
  page.items[0].tasks = Array.from({ length: 500 }, (_, position) => ({
    ...template, id: `task-${position}`, title: `Task ${position}`, position,
  }));
  page.items[1].tasks = [];
  const columns = selectFilteredColumns(normalizeBoard(page), emptyFilters, 0);
  const html = renderToStaticMarkup(createElement(KanbanList, { columns, onOpenTask() {} }));
  assert.match(html, /aria-rowcount="501"/);
  assert.match(html, /Task 0/);
  assert.doesNotMatch(html, /Task 499/);
  assert.ok([...html.matchAll(/role="row"/g)].length < 20);
});

test("board pages load in bounded batches and keep the first copy of overlapping tasks", async (caseTest) => {
  const load = await loadSource(caseTest);
  const { store } = await load("app/store.ts");
  const { kanbanQuery } = await load("features/board/api/kanban-query.ts");
  const { baseApi } = await load("lib/base-api.ts");
  const board = makeBoard();
  const [a, hidden, b] = board.items[0].tasks;
  const [c] = board.items[1].tasks;
  const pages = [[a], [b], [{ ...b, title: "Duplicate" }, hidden], [c], []];
  let inFlight = 0;
  let peak = 0;
  caseTest.mock.method(globalThis, "fetch", async (url) => {
    const page = Number(new URL(url).searchParams.get("page") ?? 1);
    if (page > 1) {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, page === 2 ? 25 : 5));
      inFlight -= 1;
    }
    return Response.json({ ...board, meta: { ...board.meta, totalPages: 5 }, items: board.items.map((column) => ({
      ...column, tasks: pages[page - 1].filter((task) => task.columnId === column.id),
    })) });
  });
  const subscription = store.dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate("paged-board"));
  caseTest.after(() => { subscription.unsubscribe(); store.dispatch(baseApi.util.resetApiState()); });
  const result = await subscription.unwrap();
  assert.equal(peak, 3);
  assert.deepEqual(result.taskIdsByColumn, { todo: ["a", "hidden", "b"], done: ["c"] });
  assert.equal(result.tasks.entities.b.title, b.title);
});

test("failed API move rolls back immediately and exposes the API error", async (caseTest) => {
  const load = await loadSource(caseTest);
  const { store } = await load("app/store.ts");
  const { kanbanQuery } = await load("features/board/api/kanban-query.ts");
  const { queueTaskMove, selectKanbanMoves } = await load("features/board/store/kanban-moves.ts");
  const { baseApi } = await load("lib/base-api.ts");
  const boardId = "board-a";
  const selectBoard = kanbanQuery.endpoints.getKanbanTasks.select(boardId);
  const readBoard = () => {
    const state = store.getState();
    return selectProjectedBoard(selectBoard(state).data, selectKanbanMoves(state, boardId).pending);
  };
  let rejectMove;
  const request = new Promise((resolve) => { rejectMove = resolve; });
  const fetchMock = caseTest.mock.method(globalThis, "fetch", async (url, init) => {
    if (new URL(url).pathname === "/tasks/b/move") {
      assert.deepEqual(JSON.parse(init.body), { destinationColumnId: "done", position: 0 });
      return request;
    }
    return Response.json(makeBoard());
  });
  const subscription = store.dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate(boardId));
  caseTest.after(() => {
    subscription.unsubscribe();
    store.dispatch(baseApi.util.resetApiState());
  });
  await subscription.unwrap();

  const move = store.dispatch(queueTaskMove(boardId, "b", "done", { position: 0 }));
  assert.deepEqual(readBoard().taskIdsByColumn.done, ["b", "c"]);
  rejectMove(Response.json({ message: "Không thể di chuyển thẻ." }, { status: 500 }));
  await move;

  assert.deepEqual(readBoard().taskIdsByColumn.todo, ["a", "hidden", "b"]);
  assert.deepEqual(readBoard().taskIdsByColumn.done, ["c"]);
  assert.equal(selectKanbanMoves(store.getState(), boardId).error, "Không thể di chuyển thẻ.");
  assert.ok(fetchMock.mock.calls.some(({ arguments: args }) => new URL(args[0]).pathname === "/tasks/b/move"));
});

test("successful API move commits the server position to the normalized cache", async (caseTest) => {
  const load = await loadSource(caseTest);
  const { store } = await load("app/store.ts");
  const { kanbanQuery } = await load("features/board/api/kanban-query.ts");
  const { queueTaskMove } = await load("features/board/store/kanban-moves.ts");
  const { baseApi } = await load("lib/base-api.ts");
  const boardId = "board-a";
  const page = makeBoard();
  let saved = false;
  let finishRefetch;
  const refetch = new Promise((resolve) => { finishRefetch = resolve; });
  caseTest.mock.method(globalThis, "fetch", async (url) => {
    if (new URL(url).pathname === "/tasks/b/move") {
      saved = true;
      return Response.json({ ...page.items[0].tasks[2], columnId: "done", position: 1 });
    }
    return saved ? refetch : Response.json(page);
  });
  const subscription = store.dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate(boardId));
  caseTest.after(() => {
    finishRefetch(Response.json(page));
    subscription.unsubscribe();
    store.dispatch(baseApi.util.resetApiState());
  });
  await subscription.unwrap();
  await store.dispatch(queueTaskMove(boardId, "b", "done", { position: 0 }));

  const cache = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(store.getState()).data;
  assert.deepEqual(cache.taskIdsByColumn.done, ["c", "b"]);
  assert.equal(cache.tasks.entities.b.columnId, "done");
  assert.equal(cache.tasks.entities.b.position, 1);
});

test("undo and redo replay a saved move through the API", async (t) => {
  const load = await loadSource(t);
  const { store } = await load("app/store.ts");
  const { kanbanQuery } = await load("features/board/api/kanban-query.ts");
  const { queueTaskMove, replayTaskMove, selectKanbanMoves } = await load("features/board/store/kanban-moves.ts");
  const { baseApi } = await load("lib/base-api.ts");
  const boardId = "undo-board";
  const page = makeBoard();
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    if (!init?.body) return Response.json(page);
    const body = JSON.parse(init.body);
    requests.push(body);
    const source = page.items.find(({ tasks }) => tasks.some(({ id }) => id === "b"));
    const destination = page.items.find(({ id }) => id === body.destinationColumnId);
    const [moved] = source.tasks.splice(source.tasks.findIndex(({ id }) => id === "b"), 1);
    moved.columnId = destination.id;
    destination.tasks.splice(body.position, 0, moved);
    for (const column of new Set([source, destination])) {
      column.tasks.forEach((task, position) => { task.position = position; });
    }
    return Response.json(moved);
  });
  const subscription = store.dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate(boardId));
  t.after(() => {
    subscription.unsubscribe();
    store.dispatch(baseApi.util.resetApiState());
  });
  await subscription.unwrap();
  const board = () => kanbanQuery.endpoints.getKanbanTasks.select(boardId)(store.getState()).data;

  await store.dispatch(queueTaskMove(boardId, "b", "done", { position: 0 }));
  assert.deepEqual(board().taskIdsByColumn.done, ["b", "c"]);
  await store.dispatch(replayTaskMove(boardId, "undo"));
  assert.deepEqual(board().taskIdsByColumn.todo, ["a", "hidden", "b"]);
  assert.equal(selectKanbanMoves(store.getState(), boardId).redo.length, 1);
  await store.dispatch(replayTaskMove(boardId, "redo"));
  assert.deepEqual(board().taskIdsByColumn.done, ["b", "c"]);
  assert.deepEqual(requests, [
    { destinationColumnId: "done", position: 0 },
    { destinationColumnId: "todo", position: 2 },
    { destinationColumnId: "done", position: 0 },
  ]);
});
