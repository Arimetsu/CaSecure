import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function AppShell() {
  const location = useLocation()

  return (
    <main className="app-layout">
      <Navbar />
      <div className="app-body">
        <Sidebar />
        <section className="app-content">
          <AnimatePresence mode="wait">
            <Outlet key={location.pathname} />
          </AnimatePresence>
        </section>
      </div>
    </main>
  )
}

export default AppShell
