import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Spline Sans — the single type family across the entire product.
import '@fontsource/spline-sans/400.css'
import '@fontsource/spline-sans/500.css'
import '@fontsource/spline-sans/600.css'
import '@fontsource/spline-sans/700.css'

import '@/styles/globals.css'
import { App } from '@/app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
