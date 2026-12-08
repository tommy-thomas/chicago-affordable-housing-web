import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { registerServiceWorker } from './pwa'
import { FavoritesProvider } from './hooks/FavoritesProvider'
import { TrackingProvider } from './hooks/TrackingProvider'
import { NearMeProvider } from './hooks/NearMeProvider'
import { LanguageProvider } from './i18n/LanguageProvider'
import '@fontsource-variable/big-shoulders/wght.css'
import '@fontsource-variable/roboto/wght.css'
import '@fontsource-variable/lora/wght.css'
import './index.css'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <FavoritesProvider>
          <TrackingProvider>
            <NearMeProvider>
              <HashRouter>
                <App />
              </HashRouter>
            </NearMeProvider>
          </TrackingProvider>
        </FavoritesProvider>
      </QueryClientProvider>
    </LanguageProvider>
  </StrictMode>,
)
