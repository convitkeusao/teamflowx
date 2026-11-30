import { useEffect } from "react";
import { useAppDispatch } from "@/app/hooks";
import { API_ORIGIN, api } from "@/lib/http";
import { baseApi } from "@/lib/base-api";
import { useGetAccountQuery } from "@/features/profile";
import { cacheCreatedTask, kanbanQuery } from "../api/kanban-query";
import type { Task } from "../types/index";
import { taskDraftActions } from "../store/task-drafts.slice";
import { applyRealtimeTaskMove } from "../store/board-order.slice";
import { selectKanbanMoves } from "../store/board.selectors";

type BoardAck = (error: Error | null, result?: { success: boolean; boardId?: string }) => void;
type BoardSocket = {
  connected: boolean;
  connect(): void;
  disconnect(): void;
  on(event: "connect", callback: () => void): void;
  on(event: "disconnect", callback: (reason: string) => void): void;
  on(event: "connect_error", callback: (error: Error) => void): void;
  off(event: "connect", callback: () => void): void;
  off(event: "disconnect", callback: () => void): void;
  onAny(callback: (event: string, payload: unknown) => void): void;
  offAny(callback: (event: string, payload: unknown) => void): void;
  timeout(ms: number): BoardSocket;
  emit(event: "board:join" | "board:leave", payload: { boardId: string }, callback?: BoardAck): void;
};

type SocketFactory = (
  origin: string,
  options: {
    autoConnect: boolean;
    withCredentials: boolean;
    path?: string;
    transports?: ["polling"];
    addTrailingSlash?: boolean;
  },
) => BoardSocket;

type SharedConnection = {
  userId: string;
  socket: BoardSocket;
  boards: Map<string, number>;
  idleTimer?: ReturnType<typeof setTimeout>;
};

const REFRESH_WINDOW_MS = 100;
const SOCKET_IDLE_MS = 2_000;
let loadingClient: Promise<SocketFactory> | undefined;
let connection: SharedConnection | undefined;

function loadSocketClient() {
  const clientWindow = window as Window & { io?: SocketFactory };
  if (clientWindow.io) return Promise.resolve(clientWindow.io);
  loadingClient ??= new Promise<SocketFactory>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${API_ORIGIN}/socket.io/socket.io.js`;
    script.onload = () => {
      if (clientWindow.io) resolve(clientWindow.io);
      else reject(new Error("Socket.IO client unavailable"));
      script.remove();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Socket.IO client unavailable"));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    loadingClient = undefined;
    throw error;
  });
  return loadingClient;
}

function getConnection(createSocket: SocketFactory, userId: string): SharedConnection {
  if (connection?.userId === userId) {
    clearTimeout(connection.idleTimer);
    return connection;
  }
  connection?.socket.disconnect();

  const apiUrl = new URL(API_ORIGIN, window.location.href);
  const proxyPath = API_ORIGIN.startsWith("/") ? apiUrl.pathname : "";
  const socket = createSocket(apiUrl.origin, {
    autoConnect: false,
    withCredentials: true,
    ...(proxyPath && {
      path: `${proxyPath}/socket.io`,
      transports: ["polling"],
      addTrailingSlash: false,
    }),
  });
  const current: SharedConnection = { userId, socket, boards: new Map() };
  let sessionRechecked = false;
  function recheckSession() {
    if (sessionRechecked || connection !== current || !current.boards.size) return;
    sessionRechecked = true;
    void api("/users/me").then(() => {
      if (connection === current && current.boards.size && !socket.connected) socket.connect();
    }).catch(() => {
      // REST remains available while the session or network recovers.
    });
  }
  socket.on("connect", () => { sessionRechecked = false; });
  socket.on("disconnect", (reason) => {
    if (reason === "io server disconnect") recheckSession();
  });
  socket.on("connect_error", (error) => {
    if (error.message === "Realtime authentication required.") recheckSession();
  });
  connection = current;
  return current;
}

type BoardEvent = Record<string, unknown> & { boardId: string; taskId?: string };
type RealtimeTag = {
  type: "KanbanTasks" | "KanbanLabels" | "TaskDetails" | "TaskChecklist" | "TaskComments" | "MyTasks" | "ProjectActivity";
  id?: string;
};

function isBoardEvent(value: unknown): value is BoardEvent {
  return typeof value === "object" && value !== null && "boardId" in value && typeof value.boardId === "string"
    && (!("taskId" in value) || typeof value.taskId === "string");
}

export function useBoardRealtime(boardId: string, groupId: string) {
  const dispatch = useAppDispatch();
  const userId = useGetAccountQuery().currentData?.user?.id;

  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    let release: (() => void) | undefined;
    let joinRetry: ReturnType<typeof setTimeout> | undefined;
    let refresh: ReturnType<typeof setTimeout> | undefined;
    let needsSnapshot = dispatch((_dispatch, getState) =>
      kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data !== undefined,
    );
    let generation = 0;
    const tags = new Map<string, RealtimeTag>();

    function invalidate(type: RealtimeTag["type"], id?: string) {
      tags.set(`${type}:${id ?? ""}`, id === undefined ? { type } : { type, id });
      refresh ??= setTimeout(() => {
        refresh = undefined;
        const pending = [...tags.values()];
        tags.clear();
        dispatch(baseApi.util.invalidateTags(pending));
      }, REFRESH_WINDOW_MS);
    }

    function resync() {
      invalidate("KanbanTasks", boardId);
      invalidate("KanbanLabels", boardId);
      invalidate("MyTasks");
      invalidate("ProjectActivity", groupId);
      dispatch((_dispatch, getState) => {
        const board = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data;
        for (const taskId of board?.tasks.ids ?? []) {
          invalidate("TaskDetails", taskId);
          invalidate("TaskChecklist", taskId);
          invalidate("TaskComments", taskId);
        }
      });
    }

    function onEvent(event: string, payload: unknown) {
      if (!event.startsWith("board:") || !isBoardEvent(payload) || payload.boardId !== boardId) return;
      const { taskId } = payload;
      if (event.startsWith("board:comment:")) {
        if (taskId) invalidate("TaskComments", taskId);
        if (event !== "board:comment:updated") invalidate("ProjectActivity", groupId);
      } else if (event.startsWith("board:checklist:")) {
        if (taskId) {
          invalidate("TaskChecklist", taskId);
          if (event !== "board:checklist:reordered" && event !== "board:checklist:item:updated") {
            invalidate("TaskDetails", taskId);
          }
        }
        invalidate("ProjectActivity", groupId);
      } else if (event.startsWith("board:label:")) {
        invalidate("KanbanLabels", boardId);
        if (event !== "board:label:created") {
          invalidate("KanbanTasks", boardId);
          invalidate("TaskDetails");
        }
        invalidate("ProjectActivity", groupId);
      } else if (event.startsWith("board:task:")) {
        if (event === "board:task:created") {
          const task = payload.task as Task | undefined;
          if (task && task.id === taskId && task.column?.boardId === boardId && Array.isArray(task.labels)) {
            void dispatch(cacheCreatedTask(boardId, task)).then((cached) => {
              if (cached) dispatch(taskDraftActions.removed({ boardId, id: task.id }));
              else if (!disposed) invalidate("KanbanTasks", boardId);
            });
            if (task.assigneeId) invalidate("MyTasks");
          } else {
            invalidate("KanbanTasks", boardId);
            invalidate("MyTasks");
          }
          invalidate("ProjectActivity", groupId);
          return;
        }
        const isMove = event === "board:task:moved" || event === "board:task:reordered";
        const patched = isMove && dispatch((send, getState) => {
          const state = getState();
          const board = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(state);
          if (board.status !== "fulfilled" || !board.data || tags.has(`KanbanTasks:${boardId}`)) return false;
          if (selectKanbanMoves(state, boardId).pending.length) return false;
          const updated = applyRealtimeTaskMove(board.data, payload);
          if (!updated) return false;
          if (updated !== board.data) send(kanbanQuery.util.updateQueryData("getKanbanTasks", boardId, () => updated));
          return true;
        });
        if (!patched) invalidate("KanbanTasks", boardId);
        if (taskId) invalidate("TaskDetails", taskId);
        invalidate("MyTasks");
        invalidate("ProjectActivity", groupId);
      } else if (event.startsWith("board:column:")) {
        if (event.startsWith("board:column:divider:")) return;
        invalidate("KanbanTasks", boardId);
        invalidate("ProjectActivity", groupId);
      } else if (event === "board:activity:created") {
        invalidate("ProjectActivity", groupId);
      }
    }

    void loadSocketClient().then((createSocket) => {
      if (disposed) return;
      const current = getConnection(createSocket, userId);
      const { socket, boards } = current;
      boards.set(boardId, (boards.get(boardId) ?? 0) + 1);
      function join(attempt = 0, cycle = generation) {
        if (disposed || !socket.connected || cycle !== generation) return;
        socket.timeout(3000).emit("board:join", { boardId }, (error, result) => {
          if (disposed || cycle !== generation || !socket.connected) return;
          if (!error && result?.success && result.boardId === boardId) {
            if (needsSnapshot) resync();
            needsSnapshot = true;
          } else if (error && attempt < 2) {
            joinRetry = setTimeout(() => join(attempt + 1, cycle), 400);
          }
        });
      }
      function onConnect() { join(); }
      function onDisconnect() {
        generation++;
        clearTimeout(joinRetry);
      }
      socket.on("connect", onConnect);
      socket.on("disconnect", onDisconnect);
      socket.onAny(onEvent);
      if (socket.connected) join();
      else socket.connect();

      release = () => {
        socket.off("connect", onConnect);
        socket.off("disconnect", onDisconnect);
        socket.offAny(onEvent);
        const count = (boards.get(boardId) ?? 1) - 1;
        if (count > 0) boards.set(boardId, count);
        else {
          boards.delete(boardId);
          if (socket.connected) socket.emit("board:leave", { boardId });
        }
        if (boards.size === 0) {
          current.idleTimer = setTimeout(() => {
            if (connection === current && !boards.size) {
              connection = undefined;
              socket.disconnect();
            }
          }, SOCKET_IDLE_MS);
        }
      };
    }).catch(() => {
      // The board remains usable through REST.
    });

    return () => {
      disposed = true;
      clearTimeout(joinRetry);
      clearTimeout(refresh);
      release?.();
    };
  }, [boardId, groupId, dispatch, userId]);
}
