'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { FavoritesFlowManager } from '@/presentation/components/FavoritesFlowManager'
import { AuthContextProviderNext } from '@/presentation/contexts/AuthContextProviderNext'
import { FavoritesProvider } from '@/presentation/contexts/FavoritesContext'
import { LyaChatProvider } from '@/presentation/contexts/LyaChatContext'
import { ProfileProvider } from '@/presentation/contexts/ProfileContext'
import { PropertyActionsProvider } from '@/presentation/contexts/PropertyActionsContext'
import { ThemeProvider, useTheme } from '@/presentation/contexts/ThemeContext'

/* Resets any overflow lock (from modals/sheets) whenever the route changes */
function RouteOverflowReset() {
  const pathname = usePathname()
  useEffect(() => {
    document.body.style.overflow = ''
  }, [pathname])
  return null
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
})

function AppProviders({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme()

  return (
    <AuthContextProviderNext>
      <PropertyActionsProvider>
        <FavoritesProvider>
          <ProfileProvider>
            <LyaChatProvider>
              {children}
              <RouteOverflowReset />
              <FavoritesFlowManager />
              <ToastContainer
                position="bottom-left"
                autoClose={3000}
                hideProgressBar
                newestOnTop
                closeOnClick
                pauseOnHover
                theme={theme}
                toastStyle={{
                  borderRadius: '12px',
                  fontFamily: 'Manrope, sans-serif',
                  fontSize: '14px',
                  boxShadow:
                    '0px 0px 1px 0px rgba(26,26,26,0.1), 0px 4px 16px 0px rgba(26,26,26,0.12)',
                }}
              />
            </LyaChatProvider>
          </ProfileProvider>
        </FavoritesProvider>
      </PropertyActionsProvider>
    </AuthContextProviderNext>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense>
        <ThemeProvider>
          <AppProviders>{children}</AppProviders>
        </ThemeProvider>
      </Suspense>
    </QueryClientProvider>
  )
}
