import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/theme.css'
import './styles/global.css'
import { watchDisplayFont } from './styles/displayFont.ts'
import App from './App.tsx'

void watchDisplayFont()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
