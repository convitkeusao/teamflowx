import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './app/store'
import './app/styles/global.css'
import AppRouter from './app/router/AppRouter'
import { NotificationProvider } from './shared/notifications/NotificationProvider'
import { KanbanViewProvider } from './features/kanban/state/kanban-view'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <NotificationProvider>
        <KanbanViewProvider><AppRouter /></KanbanViewProvider>
      </NotificationProvider>
    </Provider>
  </StrictMode>,
)
