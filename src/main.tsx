import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource/silkscreen/latin-400.css'
import './styles.css'
import './touch.css'
import './studio.css'
import './workbench.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
