import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './app/store'
import './styles/global.css'
import AppRouter from './app/router'
import { NotificationProvider } from './app/providers/NotificationProvider'
import { KanbanViewProvider } from './features/board/store/kanban-view'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <NotificationProvider>
        <KanbanViewProvider><AppRouter /></KanbanViewProvider>
      </NotificationProvider>
    </Provider>
  </StrictMode>,
)
