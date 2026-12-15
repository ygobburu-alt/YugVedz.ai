import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/500.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource-variable/lexend'
import './styles.css'
import App from './App'
import { SupportProvider } from './support/SupportContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SupportProvider>
      <App />
    </SupportProvider>
  </StrictMode>,
)
