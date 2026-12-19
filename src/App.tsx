import { BoardSwitcher } from './components/BoardSwitcher'
import { BoardView } from './components/BoardView'
import { LiveAnnouncer } from './components/LiveAnnouncer'
import { ThemeToggle } from './components/ThemeToggle'

// original advance version
function App() {
  return (
    <LiveAnnouncer>
      <div className="app">
        <header className="app-header">
          <h1 className="app-header__title">Kanban</h1>
          <div className="app-header__controls">
            <BoardSwitcher />
          </div>
          <ThemeToggle />
        </header>
        <main className="app-main">
          <BoardView />
        </main>
      </div>
    </LiveAnnouncer>
  )
}

export default App
