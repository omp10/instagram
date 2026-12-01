import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { BRAND } from './constants/brand'
import './index.css'
import { syncStatusBar } from './lib/statusbar'

document.title = BRAND.name
syncStatusBar()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
