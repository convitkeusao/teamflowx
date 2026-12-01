import { useEffect } from "react";
import { useAppDispatch } from "@/app/hooks";
import type { AppDispatch } from "@/app/store";
import { API_ORIGIN, sessionEvents } from "@/lib/http";
import { baseApi } from "@/lib/base-api";
import { useGetAccountQuery } from "@/features/profile";
import { accountQuery } from "@/features/profile/api/account-query";
import { applyTaskEdit, cacheCreatedTask, kanbanQuery } from "../api/kanban-query";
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
  removeAllListeners(): void;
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
    addTrailingSlash?: boolean;
    transports: ["websocket"];
    reconnectionDelay: number;
    reconnectionDelayMax: number;
    randomizationFactor: number;
  },
) => BoardSocket;

type SharedConnection = {
  userId: string;
  socket: BoardSocket;
  listener?: (event: string, payload: unknown) => void;
  boards: Map<string, RoomSubscription>;
  idleTimer?: number;
};

type BoardObserver = { onEvent: (event: string, payload: unknown) => void; onJoin: () => void };
type RoomSubscription = {
  observers: Set<BoardObserver>;
  retry?: ReturnType<typeof setTimeout>;
  generation: number;
};

const REFRESH_WINDOW_MS = 100;
const SOCKET_IDLE_MS = 30_000;
let loadingClient: Promise<SocketFactory> | undefined;
let connection: SharedConnection | undefined;

function closeConnection() {
  const current = connection;
  if (!current) return;
  connection = undefined;
  window.clearTimeout(current.idleTimer);
  for (const room of current.boards.values()) clearTimeout(room.retry);
  current.boards.clear();
  if (current.listener) current.socket.offAny(current.listener);
  current.socket.removeAllListeners();
  current.socket.disconnect();
}

sessionEvents.addEventListener("logout", closeConnection);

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

function getConnection(createSocket: SocketFactory, userId: string, dispatch: AppDispatch): SharedConnection {
  if (connection?.userId === userId) {
    window.clearTimeout(connection.idleTimer);
    return connection;
  }
  closeConnection();

  const apiUrl = new URL(API_ORIGIN, window.location.href);
  const pathPrefix = apiUrl.pathname.replace(/\/+$/, "");
  const socket = createSocket(apiUrl.origin, {
    autoConnect: false,
    withCredentials: true,
    path: `${pathPrefix}/socket.io`,
    addTrailingSlash: !(apiUrl.origin === window.location.origin && pathPrefix === "/api"),
    transports: ["websocket"],
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 15_000,
    randomizationFactor: 0.5,
  });
  const current: SharedConnection = { userId, socket, boards: new Map() };
  let sessionRechecked = false;
  function recheckSession() {
    if (sessionRechecked || connection !== current || !current.boards.size) return;
    sessionRechecked = true;
    void dispatch(accountQuery.endpoints.getAccount.initiate(undefined, {
      subscribe: false,
      forceRefetch: true,
    })).unwrap().then(({ user }) => {
      if (user.id !== userId) return;
      if (connection === current && current.boards.size && !socket.connected) socket.connect();
    }).catch(() => {
      // REST remains available while the session or network recovers.
    });
  }
  socket.on("connect", () => {
    sessionRechecked = false;
    for (const [boardId, room] of current.boards) joinRoom(current, boardId, room);
  });
  socket.on("disconnect", (reason) => {
    for (const room of current.boards.values()) {
      room.generation++;
      clearTimeout(room.retry);
    }
    if (reason === "io server disconnect") recheckSession();
  });
  socket.on("connect_error", (error) => {
    if (error.message === "Realtime authentication required.") recheckSession();
  });
  current.listener = (event, payload) => {
    if (!isBoardEvent(payload)) return;
    current.boards.get(payload.boardId)?.observers.values().next().value?.onEvent(event, payload);
  };
  socket.onAny(current.listener);
  connection = current;
  return current;
}

function joinRoom(current: SharedConnection, boardId: string, room: RoomSubscription, attempt = 0) {
  const { socket, boards } = current;
  const generation = ++room.generation;
  const startedAt = performance.now();
  socket.timeout(3_000).emit("board:join", { boardId }, (error, result) => {
    if (!socket.connected || boards.get(boardId) !== room || room.generation !== generation) return;
    const success = !error && result?.success === true && result.boardId === boardId;
    if (import.meta.env?.VITE_REALTIME_TIMING === "true") {
      console.info({ event: "realtime_join_rtt", ms: performance.now() - startedAt, success });
    }
    if (success) {
      room.observers.values().next().value?.onJoin();
    } else if (error && attempt < 2) {
      room.retry = setTimeout(() => joinRoom(current, boardId, room, attempt + 1), 400 * 2 ** attempt);
    }
  });
}

function subscribeBoard(current: SharedConnection, boardId: string, observer: BoardObserver) {
  const { socket, boards } = current;
  const existingRoom = boards.get(boardId);
  const room = existingRoom ?? { observers: new Set<BoardObserver>(), generation: 0 };
  room.observers.add(observer);
  if (!existingRoom) {
    boards.set(boardId, room);
    if (socket.connected) joinRoom(current, boardId, room);
    else socket.connect();
  }
  return () => {
    if (connection !== current || boards.get(boardId) !== room) return;
    room.observers.delete(observer);
    if (room.observers.size) return;
    clearTimeout(room.retry);
    boards.delete(boardId);
    if (socket.connected) socket.emit("board:leave", { boardId });
    if (!boards.size) current.idleTimer = window.setTimeout(() => {
      if (connection === current && !boards.size) closeConnection();
    }, SOCKET_IDLE_MS);
  };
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
    let refresh: ReturnType<typeof setTimeout> | undefined;
    let needsSnapshot = dispatch((_dispatch, getState) =>
      kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data !== undefined,
    );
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
        if (event === "board:task:updated") {
          const task = payload.task as Task | undefined;
          if (taskId && task?.id === taskId && task.column?.boardId === boardId &&
              typeof task.updatedAt === "string" && Array.isArray(task.labels) &&
              dispatch(applyTaskEdit(boardId, task))) {
            invalidate("MyTasks");
            invalidate("ProjectActivity", groupId);
            return;
          }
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
      const current = getConnection(createSocket, userId, dispatch);
      release = subscribeBoard(current, boardId, {
        onEvent,
        onJoin: () => {
          if (needsSnapshot) resync();
          needsSnapshot = true;
        },
      });
    }).catch(() => {
      // The board remains usable through REST.
    });

    return () => {
      disposed = true;
      clearTimeout(refresh);
      release?.();
    };
  }, [boardId, groupId, dispatch, userId]);
}
