import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement } from "react";
import { Provider } from "react-redux";
import { JSDOM } from "jsdom";
import { test } from "./spec-runner.mjs";
import { loadSource, makeBoard } from "./kanban-fixture.mjs";

const require = createRequire(import.meta.url);

test("comments refresh only their queries, moves patch the board, and board switches reuse the connection", async (t) => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const requests = [];
  const listeners = new Map();
  const boardListeners = new Set();
  const subscriptions = [];
  const actions = [];
  let sockets = 0;
  let store;
  let cleanup;
  let failEdit;
  const socket = {
    connected: false,
    connect() {
      this.connected = true;
      for (const listener of listeners.get("connect") ?? []) listener();
    },
    disconnect() {
      this.connected = false;
      for (const listener of listeners.get("disconnect") ?? []) listener("transport close");
    },
    on(event, listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(listener);
    },
    off(event, listener) { listeners.get(event)?.delete(listener); },
    removeAllListeners() { listeners.clear(); },
    onAny(listener) { boardListeners.add(listener); },
    offAny(listener) { boardListeners.delete(listener); },
    timeout() { return this; },
    emit(event, { boardId }, callback) {
      actions.push([event, boardId]);
      callback?.(null, { success: true, boardId });
    },
  };
  dom.window.io = (_origin, options) => {
    assert.deepEqual(options.transports, ["websocket"]);
    sockets++;
    return socket;
  };

  const replacements = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement,
    Node: dom.window.Node,
    MutationObserver: dom.window.MutationObserver,
    fetch: async (url, options) => {
      const { pathname } = new URL(url, dom.window.location.href);
      requests.push(pathname);
      if (pathname === "/tasks/a" && options?.method === "PATCH") {
        return new Promise((resolve) => { failEdit = () => resolve(Response.json({}, { status: 400 })); });
      }
      if (pathname === "/users/me") return Response.json({ user: { id: "member-a" } });
      if (pathname === "/boards/board-a/tasks") return Response.json(makeBoard());
      if (pathname === "/boards/board-a/labels") return Response.json([]);
      return Response.json({ items: [], meta: { page: 1, totalPages: 0, total: 0 } });
    },
  };
  const globals = new Map();
  t.after(() => {
    cleanup?.();
    for (const subscription of subscriptions) subscription.unsubscribe();
    if (store) store.dispatch({ type: "teamflowApi/resetApiState" });
    dom.window.close();
    for (const [key, previous] of globals) {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  for (const [key, value] of Object.entries(replacements)) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }

  const { act, render, waitFor, cleanup: cleanupReact } = require("@testing-library/react/pure");
  cleanup = cleanupReact;
  const load = await loadSource(t);
  const { store: appStore } = await load("app/store.ts");
  store = appStore;
  const { kanbanQuery } = await load("features/board/api/kanban-query.ts");
  const { useBoardRealtime } = await load("features/board/hooks/use-board-realtime.ts");
  const { api } = await load("lib/http.ts");
  function Board({ boardId }) {
    useBoardRealtime(boardId, "project-a");
    return null;
  }
  const renderBoard = (boardId) => createElement(Provider, { store }, createElement(Board, { boardId }));
  const { getKanbanTasks, getKanbanLabels, getTaskComments, getMyTasks, getProjectActivities } = kanbanQuery.endpoints;
  for (const query of [
    getKanbanTasks.initiate("board-a"),
    getKanbanLabels.initiate("board-a"),
    getTaskComments.initiate({ taskId: "b", page: 1 }),
    getMyTasks.initiate(1),
    getProjectActivities.initiate({ projectId: "project-a", page: 1 }),
    getProjectActivities.initiate({ projectId: "project-b", page: 1 }),
  ]) subscriptions.push(store.dispatch(query));
  await Promise.all(subscriptions.map((subscription) => subscription.unwrap()));
  const view = render(renderBoard("board-a"));
  await waitFor(() => assert.deepEqual(actions, [["board:join", "board-a"]]));
  const duplicate = render(renderBoard("board-a"));
  // Allow the initial snapshot refresh for a board already in the cache.
  await waitFor(() => assert.equal(requests.filter((path) => path === "/boards/board-a/tasks").length, 2));
  await waitFor(() => assert.equal(getKanbanTasks.select("board-a")(store.getState()).status, "fulfilled"));
  assert.deepEqual(actions, [["board:join", "board-a"]]);
  assert.equal(boardListeners.size, 1);
  duplicate.unmount();
  requests.length = 0;

  function receive(event, payload) {
    act(() => {
      for (const listener of boardListeners) listener(event, { boardId: "board-a", ...payload });
    });
  }
  receive("board:comment:created", { taskId: "b" });
  receive("board:comment:created", { taskId: "b" });
  await waitFor(() => assert.deepEqual([...requests].sort(), ["/projects/project-a/activities", "/tasks/b/comments"]));
  requests.length = 0;
  receive("board:task:moved", { taskId: "b", fromColumnId: "todo", toColumnId: "done", oldPosition: 2, newPosition: 0 });
  assert.deepEqual(getKanbanTasks.select("board-a")(store.getState()).data.taskIdsByColumn.done, ["b", "c"]);
  await waitFor(() => assert.deepEqual([...requests].sort(), ["/projects/project-a/activities", "/tasks/mine"]));

  requests.length = 0;
  const newTask = { ...makeBoard().items[0].tasks[0], id: "new-task", position: 2, assigneeId: null };
  receive("board:task:created", { taskId: newTask.id, task: newTask });
  receive("board:task:created", { taskId: newTask.id, task: newTask });
  await waitFor(() => assert.deepEqual(getKanbanTasks.select("board-a")(store.getState()).data.taskIdsByColumn.todo, ["a", "hidden", "new-task"]));
  await waitFor(() => assert.deepEqual(requests, ["/projects/project-a/activities"]));

  requests.length = 0;
  const editedTask = { ...makeBoard().items[0].tasks[0], title: "Remote edit", updatedAt: "2099-01-01T00:00:00.000Z" };
  const cachedTitle = () => getKanbanTasks.select("board-a")(store.getState()).data.tasks.entities.a.title;
  receive("board:task:updated", { taskId: "a", task: editedTask });
  assert.equal(cachedTitle(), "Remote edit");
  await waitFor(() => assert.deepEqual([...requests].sort(), ["/projects/project-a/activities", "/tasks/mine"]));
  requests.length = 0;
  const edit = store.dispatch(kanbanQuery.endpoints.updateTaskDetails.initiate({
    taskId: "a", boardId: "board-a", changes: { title: "Optimistic edit" },
  }));
  assert.equal(cachedTitle(), "Optimistic edit");
  await waitFor(() => assert.ok(failEdit));
  failEdit();
  await edit;
  await waitFor(() => assert.equal(cachedTitle(), "Remote edit"));
  assert.deepEqual(requests, ["/tasks/a"]);

  requests.length = 0;
  act(() => {
    socket.disconnect();
    socket.connect();
  });
  await waitFor(() => assert.deepEqual([...requests].sort(), [
    "/boards/board-a/labels", "/boards/board-a/tasks", "/projects/project-a/activities",
    "/tasks/b/comments", "/tasks/mine",
  ]));

  view.rerender(renderBoard("board-b"));
  await waitFor(() => assert.deepEqual(actions, [
    ["board:join", "board-a"], ["board:join", "board-a"],
    ["board:leave", "board-a"], ["board:join", "board-b"],
  ]));
  assert.equal(sockets, 1);
  await api("/auth/logout", { method: "POST" });
  assert.equal(socket.connected, false);
  assert.equal(boardListeners.size, 0);
});
