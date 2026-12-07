import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(new URL('./sw.js', document.baseURI))
    .catch(() => {
      // The application remains available when service workers are disabled.
    })
}
