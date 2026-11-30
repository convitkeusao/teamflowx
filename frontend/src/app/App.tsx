import { Provider } from "react-redux";
import { KanbanViewProvider } from "@/features/board";
import { NotificationProvider } from "./providers/NotificationProvider";
import AppRouter from "./router";
import { store } from "./store";

export default function App() {
  return (
    <Provider store={store}>
      <NotificationProvider>
        <KanbanViewProvider><AppRouter /></KanbanViewProvider>
      </NotificationProvider>
    </Provider>
  );
}
