import { useEffect } from "react";
import { useAppDispatch } from "@/app/hooks";
import { API_ORIGIN, api } from "@/lib/http";
import { baseApi } from "@/lib/base-api";
import { useGetAccountQuery } from "@/features/profile";

type BoardSocket = {
  connected: boolean;
  connect(): void;
  disconnect(): void;
  on(event: "connect", callback: () => void): void;
  on(event: "disconnect", callback: (reason: string) => void): void;
  onAny(callback: (event: string, payload: unknown) => void): void;
  timeout(ms: number): BoardSocket;
  emit(event: "board:join", payload: { boardId: string }, callback: (error: Error | null, result?: { success: boolean }) => void): void;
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
let loadingClient: Promise<SocketFactory> | undefined;

function loadSocketClient() {
  const clientWindow = window as Window & { io?: SocketFactory };
  if (clientWindow.io) return Promise.resolve(clientWindow.io);
  loadingClient ??= new Promise<SocketFactory>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${API_ORIGIN}/socket.io/socket.io.js`;
    script.onload = () => {
      if (clientWindow.io) resolve(clientWindow.io);
      else reject(new Error("Socket.IO client unavailable"));
    };
    script.onerror = () => reject(new Error("Socket.IO client unavailable"));
    document.head.append(script);
  }).catch((error: unknown) => {
    loadingClient = undefined;
    throw error;
  });
  return loadingClient;
}

function isBoardEvent(value: unknown): value is { boardId: string; taskId?: string } {
  return typeof value === "object" && value !== null && "boardId" in value && typeof value.boardId === "string"
    && (!("taskId" in value) || typeof value.taskId === "string");
}

export function useBoardRealtime(boardId: string) {
  const dispatch = useAppDispatch();
  const userId = useGetAccountQuery().currentData?.user?.id;

  useEffect(() => {
    if (!userId) return;
    let socket: BoardSocket | undefined;
    let disposed = false;
    let joinRetry: ReturnType<typeof setTimeout> | undefined;
    let refresh: ReturnType<typeof setTimeout> | undefined;
    let hasJoined = false;
    let joinedCurrentConnection = false;
    const changedTasks = new Set<string>();

    function refreshBoard() {
      if (refresh !== undefined) return;
      refresh = setTimeout(() => {
        refresh = undefined;
        dispatch(baseApi.util.invalidateTags([
          { type: "KanbanTasks", id: boardId },
          { type: "KanbanLabels", id: boardId },
          "MyTasks",
          "ProjectActivity",
          ...[...changedTasks].flatMap((id) => [
            { type: "TaskDetails" as const, id },
            { type: "TaskChecklist" as const, id },
            { type: "TaskComments" as const, id },
          ]),
        ]));
        changedTasks.clear();
      }, 100);
    }

    function join(attempt = 0) {
      if (disposed || !socket?.connected) return;
      socket.timeout(3000).emit("board:join", { boardId }, (error, result) => {
        if (disposed) return;
        if (!error && result?.success) {
          if (hasJoined) refreshBoard();
          hasJoined = true;
          joinedCurrentConnection = true;
        } else if (attempt < 2) {
          joinRetry = setTimeout(() => join(attempt + 1), 400);
        }
      });
    }

    void loadSocketClient().then((connect) => {
      if (disposed) return;
      const apiUrl = new URL(API_ORIGIN, window.location.href);
      const proxyPath = API_ORIGIN.startsWith("/") ? apiUrl.pathname : "";
      socket = connect(apiUrl.origin, {
        autoConnect: false,
        withCredentials: true,
        ...(proxyPath && {
          path: `${proxyPath}/socket.io`,
          transports: ["polling"],
          addTrailingSlash: false,
        }),
      });
      socket.on("connect", () => join());
      socket.on("disconnect", (reason) => {
        const shouldRecheckSession = reason === "io server disconnect" && joinedCurrentConnection && !disposed;
        joinedCurrentConnection = false;
        if (shouldRecheckSession) {
          void api("/users/me").then(() => {
            if (!disposed && !socket?.connected) socket?.connect();
          }).catch(() => {
            // A revoked session must not keep reconnecting.
          });
        }
      });
      socket.onAny((event, payload) => {
        if (!event.startsWith("board:") || !isBoardEvent(payload) || payload.boardId !== boardId) return;
        if (payload.taskId) changedTasks.add(payload.taskId);
        refreshBoard();
      });
      socket.connect();
    }).catch(() => {
      // The board remains usable through REST if the realtime connection is unavailable.
    });

    return () => {
      disposed = true;
      socket?.disconnect();
      clearTimeout(joinRetry);
      clearTimeout(refresh);
    };
  }, [boardId, dispatch, userId]);
}
