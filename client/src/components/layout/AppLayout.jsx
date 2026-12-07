import { useEffect } from 'react'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

export function AppLayout({ title, subtitle, children }) {
  useEffect(() => {
    document.title = title ? `${title} | Campus360` : 'Campus360'
  }, [title])

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="app-shell">
        <Sidebar />
        <div className="main-column">
          <Navbar title={title} subtitle={subtitle} />
          <main id="main-content" className="page-main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  )
}
