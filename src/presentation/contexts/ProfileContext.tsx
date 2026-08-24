'use client'

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'

/* ── Types ── */
export interface UserData {
  name: string
  phone: string
  cpf: string
  email: string
}

export interface FamilyData {
  maritalStatus: string
  hasChildren: boolean | null
  childrenCount: number
  wantsChildren: boolean | null
  wantsChildrenCount: number
  hasPets: boolean | null
  petsCount: number
  wantsPets: boolean | null
  wantsPetsCount: number
  income: string
  workModel: string
  workRegime: string
  spouseIncome: string
  spouseWorkModel: string
  spouseWorkRegime: string
}

export interface PointOfInterest {
  id: string
  category: string
  label: string
  address: string
}

export interface PropertyProfile {
  id: string
  name: string
  count: number
}

interface ProfileContextValue {
  userData: UserData
  setUserData: (data: UserData) => void
  familyData: FamilyData
  setFamilyData: (data: FamilyData) => void
  pointsOfInterest: PointOfInterest[]
  setPointsOfInterest: (points: PointOfInterest[]) => void
  addPointOfInterest: (point: PointOfInterest) => void
  removePointOfInterest: (id: string) => void
  avatarUrl: string
  setAvatarUrl: (url: string) => void
  propertyProfiles: PropertyProfile[]
  profilePercentage: number
}

// Perfil começa VAZIO (sem dados fake). No login preenchemos com o que o usuário
// informou: telefone (OTP) ou nome/telefone/e-mail (cadastro). O resto o usuário
// completa. Antes vinha "Raquel Israel" fixo — inflava a completude e não era real.
const DEFAULT_USER: UserData = {
  name: '',
  phone: '',
  cpf: '',
  email: '',
}

const DEFAULT_FAMILY: FamilyData = {
  maritalStatus: '',
  hasChildren: null,
  childrenCount: 0,
  wantsChildren: null,
  wantsChildrenCount: 0,
  hasPets: null,
  petsCount: 0,
  wantsPets: null,
  wantsPetsCount: 0,
  income: '',
  workModel: '',
  workRegime: '',
  spouseIncome: '',
  spouseWorkModel: '',
  spouseWorkRegime: '',
}

const STORAGE_KEY_USER = 'portal-profile-user'
const STORAGE_KEY_FAMILY = 'portal-profile-family'
const STORAGE_KEY_POIS = 'portal-profile-pois'
const STORAGE_KEY_AVATAR = 'portal-profile-avatar'

// Avatar genérico (ilustração neutra, não uma "pessoa" fake). O usuário pode trocar.
const DEFAULT_AVATAR =
  'https://api.dicebear.com/7.x/notionists/svg?seed=Abyara&backgroundColor=f0f7ff'

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [userData, setUserDataState] = useState<UserData>(DEFAULT_USER)
  const [familyData, setFamilyDataState] = useState<FamilyData>(DEFAULT_FAMILY)
  const [pointsOfInterest, setPointsOfInterestState] = useState<
    PointOfInterest[]
  >([])
  const [avatarUrl, setAvatarUrlState] = useState<string>(DEFAULT_AVATAR)
  const [hydrated, setHydrated] = useState(false)

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(STORAGE_KEY_USER)
      if (storedUser) setUserDataState(JSON.parse(storedUser))
      const storedFamily = localStorage.getItem(STORAGE_KEY_FAMILY)
      if (storedFamily) setFamilyDataState(JSON.parse(storedFamily))
      const storedPois = localStorage.getItem(STORAGE_KEY_POIS)
      if (storedPois) setPointsOfInterestState(JSON.parse(storedPois))
      const storedAvatar = localStorage.getItem(STORAGE_KEY_AVATAR)
      if (storedAvatar) setAvatarUrlState(storedAvatar)
    } catch {
      /* ignore */
    }
    setHydrated(true)
  }, [])

  const setUserData = useCallback((data: UserData) => {
    setUserDataState(data)
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data))
  }, [])

  const setFamilyData = useCallback((data: FamilyData) => {
    setFamilyDataState(data)
    localStorage.setItem(STORAGE_KEY_FAMILY, JSON.stringify(data))
  }, [])

  const setPointsOfInterest = useCallback((points: PointOfInterest[]) => {
    setPointsOfInterestState(points)
    localStorage.setItem(STORAGE_KEY_POIS, JSON.stringify(points))
  }, [])

  const addPointOfInterest = useCallback((point: PointOfInterest) => {
    setPointsOfInterestState((prev) => {
      const next = [...prev, point]
      localStorage.setItem(STORAGE_KEY_POIS, JSON.stringify(next))
      return next
    })
  }, [])

  const setAvatarUrl = useCallback((url: string) => {
    setAvatarUrlState(url)
    localStorage.setItem(STORAGE_KEY_AVATAR, url)
  }, [])

  const removePointOfInterest = useCallback((id: string) => {
    setPointsOfInterestState((prev) => {
      const next = prev.filter((p) => p.id !== id)
      localStorage.setItem(STORAGE_KEY_POIS, JSON.stringify(next))
      return next
    })
  }, [])

  // Perfis de imóveis do usuário. Vazio por padrão — antes vinha um mock ("Casas
  // em condomínio", count 5) que dava 25% de completude fantasma. Enquanto não há
  // backend por usuário, começa vazio (o usuário cria em "Perfis de imóveis").
  const propertyProfiles: PropertyProfile[] = []

  /*
   * ── Profile Completion Engine ──
   *
   * 4 sections, each worth 25%:
   *
   * 1. MEUS DADOS (25%) — 4 fields, each worth 6.25%
   *    - nome (6.25%)
   *    - celular (6.25%)
   *    - e-mail (6.25%)
   *    - cpf (6.25%)
   *
   * 2. FAMILIA E RENDA (25%) — 10 fields, each worth 2.5%
   *    - estado civil (2.5%)
   *    - tem filhos (2.5%)
   *    - quer filhos (2.5%)
   *    - tem pets (2.5%)
   *    - quer pets (2.5%)
   *    - renda (2.5%)
   *    - esquema trabalho (2.5%)
   *    - regime trabalho (2.5%)
   *    - renda conjuge (2.5%)
   *    - esquema/regime conjuge (2.5%)
   *
   * 3. PONTOS DE INTERESSE (25%) — at least 1 POI = 25%, proportional up to 4
   *    - 1 ponto = 6.25%, 2 = 12.5%, 3 = 18.75%, 4+ = 25%
   *
   * 4. PERFIS DE IMOVEIS (25%) — at least 1 profile with count > 0
   *    - any profile with properties = 25%
   *
   * At first login (name + phone + email filled), user starts at ~18.75%
   */
  const profilePercentage = (() => {
    // Section 1: Meus Dados (25%)
    let meusDadosScore = 0
    if (userData.name.trim()) meusDadosScore++
    if (userData.phone.trim()) meusDadosScore++
    if (userData.email.trim()) meusDadosScore++
    if (userData.cpf.trim()) meusDadosScore++
    const meusDados = (meusDadosScore / 4) * 25

    // Section 2: Familia e Renda (25%)
    let familiaScore = 0
    if (familyData.maritalStatus) familiaScore++
    if (familyData.hasChildren !== null) familiaScore++
    if (familyData.wantsChildren !== null) familiaScore++
    if (familyData.hasPets !== null) familiaScore++
    if (familyData.wantsPets !== null) familiaScore++
    if (familyData.income) familiaScore++
    if (familyData.workModel) familiaScore++
    if (familyData.workRegime) familiaScore++
    if (familyData.spouseIncome) familiaScore++
    if (familyData.spouseWorkModel || familyData.spouseWorkRegime)
      familiaScore++
    const familia = (familiaScore / 10) * 25

    // Section 3: Pontos de Interesse (25%)
    const poisCount = Math.min(pointsOfInterest.length, 4)
    const pontosInteresse = (poisCount / 4) * 25

    // Section 4: Perfis de Imoveis (25%)
    const hasProfiles = propertyProfiles.some((p) => p.count > 0)
    const perfisImoveis = hasProfiles ? 25 : 0

    return Math.round(meusDados + familia + pontosInteresse + perfisImoveis)
  })()

  // Always render children — context provides defaults until hydrated from localStorage
  return (
    <ProfileContext.Provider
      value={{
        userData,
        setUserData,
        familyData,
        setFamilyData,
        pointsOfInterest,
        setPointsOfInterest,
        addPointOfInterest,
        removePointOfInterest,
        avatarUrl,
        setAvatarUrl,
        propertyProfiles,
        profilePercentage,
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

export const useProfile = () => {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used within ProfileProvider')
  return ctx
}
