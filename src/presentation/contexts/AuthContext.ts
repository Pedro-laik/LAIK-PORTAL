'use client'

import { createContext, useContext } from 'react'

import { IAuth } from '@/domain/models'

export const defaultContextData: IAuth & { isLoading: boolean } = {
  accessToken: undefined,
  isLoading: false,
}

export const AuthContext = createContext(defaultContextData)

export const useAuthContext = () => useContext(AuthContext)
