import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from './router'
import { useAuth } from './store/auth'
import './index.css'
import { watchKeyboard } from './lib/keyboard'

// Apply the web fonts preloaded in index.html (kept out of the render-blocking path)
const fonts = document.getElementById('gfonts')
if (fonts) fonts.rel = 'stylesheet'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } },
})

// Verify any existing session (httpOnly cookie) before protected routes render.
useAuth.getState().init()
watchKeyboard()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
)
