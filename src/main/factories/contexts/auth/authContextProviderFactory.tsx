import { ReactElement } from 'react'

import { AuthContextProvider } from '@/presentation/contexts/'
import { makeStorageAdapter } from '../../infra'

export const makeAuthContextProvider = ({
  children,
}: {
  children: ReactElement
}): ReactElement => (
  <AuthContextProvider storage={makeStorageAdapter('auth')}>
    {children}
  </AuthContextProvider>
)
