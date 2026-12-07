import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CampusDataProvider } from './context/CampusDataContext.jsx'
import { UIProvider } from './context/UIContext.jsx'
import './index.css'
import './App.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <UIProvider>
        <AuthProvider>
          <CampusDataProvider>
            <App />
          </CampusDataProvider>
        </AuthProvider>
      </UIProvider>
    </BrowserRouter>
  </StrictMode>
)
