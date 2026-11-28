import assert from "node:assert/strict";
import { test } from "./spec-runner.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { loadSource, makeBoard, member } from "./kanban-fixture.mjs";

test("workspace renders tasks from two projects and the project audit feed", async (t) => {
  const load = await loadSource(t);
  const { store } = await load("app/store.ts");
  const { baseApi } = await load("shared/api/base-api.ts");
  const { kanbanQuery } = await load("features/kanban/api/kanban-query.ts");
  const { default: MyTasksPage } = await load("features/kanban/components/MyTasksPage.tsx");
  const { default: ProjectActivity } = await load("features/groups/components/ProjectActivity.tsx");
  t.after(() => { store.dispatch(baseApi.util.resetApiState()); });
  const render = (Component, props) => renderToStaticMarkup(createElement(
    Provider, { store },
    createElement(MemoryRouter, {}, createElement(Component, props)),
  ));

  const board = makeBoard();
  const projectA = { id: "project-a", name: "Dự án Alpha" };
  const projectB = { id: "project-b", name: "Dự án Beta" };
  await store.dispatch(kanbanQuery.util.upsertQueryData("getMyTasks", 1, {
    items: [
      { ...board.items[0].tasks[0], project: projectA, boardName: "Kanban Alpha" },
      { ...board.items[1].tasks[0], project: projectB, boardName: "Kanban Beta" },
    ],
    meta: { page: 1, limit: 25, total: 2, totalPages: 1 },
  }));
  const myTasks = render(MyTasksPage, { groups: [], portalContainer: null });
  assert.match(myTasks, /Dự án Alpha/);
  assert.match(myTasks, /Dự án Beta/);
  assert.match(myTasks, /Viết tài liệu/);
  assert.match(myTasks, /Duyệt bản nháp/);

  const createdAt = "2026-11-24T12:00:00.000Z";
  await store.dispatch(kanbanQuery.util.upsertQueryData("getProjectActivities", { projectId: projectA.id, page: 1 }, {
    items: [{
      id: "activity-a", action: "TASK_MOVED",
      actor: { id: "actor-id", fullName: "An Nguyễn" },
      board: { id: "board-a", name: "Kanban Alpha" },
      metadata: { taskTitle: "Viết tài liệu", fromColumn: "Cần làm", toColumn: "Đã xong" },
      createdAt,
    }],
    meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
  }));
  const activity = render(ProjectActivity, { projectId: projectA.id });
  assert.match(activity, /An Nguyễn/);
  assert.match(activity, /Chuyển cột · Viết tài liệu \(Cần làm → Đã xong\)/);
  assert.match(activity, new RegExp(createdAt));
});

test("project dashboard uses shared Kanban counts and overdue rules across all project boards", async (t) => {
  const load = await loadSource(t);
  const { store } = await load("app/store.ts");
  const { baseApi } = await load("shared/api/base-api.ts");
  const { boardsQuery } = await load("features/boards/api/boards-query.ts");
  const { kanbanQuery } = await load("features/kanban/api/kanban-query.ts");
  const { normalizeBoard, selectFilteredColumns, selectProjectedBoard, emptyFilters } = await load("features/kanban/state/kanban-entities.ts");
  const { summarizeProject } = await load("features/groups/project-metrics.ts");
  const { default: ProjectOverview } = await load("features/groups/components/ProjectOverview.tsx");
  t.after(() => { store.dispatch(baseApi.util.resetApiState()); });

  const projectId = "project-a";
  const otherMember = { id: "member-b", fullName: "Bình Trần", avatarUrl: null };
  const members = [member, otherMember].map((user) => ({ userId: user.id, user }));
  const boards = [{ id: "board-a", name: "Kanban Alpha" }, { id: "board-b", name: "Kanban Beta" }];
  const source = makeBoard();
  const now = Date.parse("2026-11-25T00:00:00Z");
  const [firstTask, , secondTask] = source.items[0].tasks;
  secondTask.isCompleted = true;
  const extraColumn = { ...source.items[0], id: "extra", name: "Cột Beta", boardId: "board-b" };
  const extraTask = { ...firstTask, id: "extra-task", columnId: extraColumn.id, column: extraColumn, dueDate: "2026-11-25T00:00:00Z" };
  const secondBoard = normalizeBoard({ ...source, items: [{ ...extraColumn, tasks: [extraTask] }] });
  const initial = normalizeBoard(source);
  const projected = selectProjectedBoard(initial, [
    { kind: "task", taskId: firstTask.id, destinationColumnId: "done", position: 0 },
  ]);
  const currentBoards = [{ ...boards[0], data: projected }, { ...boards[1], data: secondBoard }];
  const metrics = summarizeProject(currentBoards, members, now);
  assert.equal(metrics.total, 5);
  assert.equal(metrics.completed, 1);
  assert.deepEqual(metrics.columnsByBoard.map(({ columns }) => columns.map(({ count }) => count)), [[2, 2], [1]]);
  const filtered = currentBoards.flatMap(({ data }) =>
    selectFilteredColumns(data, { ...emptyFilters, deadline: "overdue" }, now)
      .flatMap(({ tasks }) => tasks.map(({ id }) => id)),
  );
  assert.deepEqual(metrics.overdue.map(({ task }) => task.id), filtered);
  assert.deepEqual(filtered, [firstTask.id]);
  assert.equal(metrics.overdue[0].columnName, "Đã xong");

  firstTask.assigneeId = otherMember.id;
  firstTask.assignee = otherMember;
  firstTask.isCompleted = true;
  const updated = summarizeProject([{ ...boards[0], data: normalizeBoard(source) }, currentBoards[1]], members, now);
  assert.equal(updated.overdue.length, 0);
  assert.deepEqual([updated.workload.find(({ id }) => id === otherMember.id).completed, updated.completed], [1, 2]);
  assert.equal(updated.workload.find(({ id }) => id === member.id).open, 1);

  await store.dispatch(boardsQuery.util.upsertQueryData("getBoards", projectId, boards));
  for (const { id, data } of currentBoards) {
    await store.dispatch(kanbanQuery.util.upsertQueryData("getKanbanTasks", id, data));
  }
  const markup = renderToStaticMarkup(createElement(Provider, { store },
    createElement(ProjectOverview, { projectId, members }),
  ));
  assert.match(markup, /Số thẻ theo cột/);
  assert.match(markup, /Khối lượng theo thành viên/);
  assert.match(markup, /Kanban Alpha/);
  assert.match(markup, /Kanban Beta/);
  assert.match(markup, /Bình Trần/);
});
