import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { KanbanProvider } from './state/KanbanProvider'
import SimpleKanbanOnFile from './SimpleKanbanOnFile.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root was not found in index.html')
}

createRoot(rootElement).render(
  <StrictMode>
    {/* <KanbanProvider>
      <App />
    </KanbanProvider> */}
    <SimpleKanbanOnFile />
  </StrictMode>,
)
