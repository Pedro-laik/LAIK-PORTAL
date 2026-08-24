'use client'

import { MOCK_PROPERTIES } from '@/infra/mocks'
import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import { useFavorites } from '@/presentation/contexts/FavoritesContext'
import { useProfile } from '@/presentation/contexts/ProfileContext'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import { CreateListModal } from '@/presentation/pages/favorites/components/CreateListModal'
import { SelectListModal } from '@/presentation/pages/favorites/components/SelectListModal'
import {
  Add16Regular,
  ChevronRight12Regular,
  Edit20Regular,
  Edit24Regular,
  Heart24Regular,
  MoreHorizontal24Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AvatarEditModal } from './components/AvatarEditModal'
import { FamilyIncomeModal } from './components/FamilyIncomeModal'
import { MyDataModal } from './components/MyDataModal'
import { PointsOfInterestModal } from './components/PointsOfInterestModal'

/* ── Toast notification ── */
const SuccessIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
    <circle cx="11" cy="11" r="11" fill="#4ECBA0" />
    <path
      d="M7 11.5L9.5 14L15 8.5"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ErrorIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
    <circle cx="11" cy="11" r="11" fill="#F28B82" />
    <path
      d="M8 8L14 14M14 8L8 14"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

interface ToastData {
  type: 'success' | 'error'
  message: string
}

const Toast = ({
  toast,
  onDismiss,
}: { toast: ToastData; onDismiss: () => void }) => (
  <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-4 fade-in duration-300">
    <div className="flex items-center gap-3 bg-[#404040] text-white rounded-2xl px-5 py-3.5 shadow-xl min-w-[300px]">
      {toast.type === 'success' ? <SuccessIcon /> : <ErrorIcon />}
      <span className="font-manrope text-sm flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="ml-2 text-white/60 hover:text-white"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M4 4l8 8M12 4l-8 8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  </div>
)

/* ── Pencil edit button ── */
const EditButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-10 h-10 flex items-center justify-center rounded-full border border-[#d8d8d8] text-[#808080] hover:text-[#298ee6] hover:border-[#298ee6] transition-colors flex-shrink-0"
  >
    <Edit20Regular className="w-5 h-5" />
  </button>
)

/* ── Blue SVG icons for POI categories ── */
const PoiWorkIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#298ee6"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2" y="7" width="20" height="14" rx="2" />
    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
    <path d="M12 12v.01" />
    <path d="M2 12h20" />
  </svg>
)

const PoiStudyIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#298ee6"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
  </svg>
)

const PoiGymIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M15.2734 5.28679C15.5663 5.57968 15.5663 6.05455 15.2734 6.34745C14.9805 6.64034 14.5056 6.64034 14.2127 6.34745L12.6429 4.77764C12.35 4.48475 12.35 4.00987 12.6429 3.71698C12.9358 3.42409 13.4107 3.42409 13.7036 3.71698L15.2734 5.28679ZM6.90107 14.7198C7.19396 14.4269 7.19396 13.952 6.90107 13.6591L5.33126 12.0893C5.03836 11.7964 4.56349 11.7964 4.2706 12.0893C3.9777 12.3822 3.9777 12.8571 4.2706 13.15L5.84041 14.7198C6.1333 15.0127 6.60817 15.0127 6.90107 14.7198ZM18.4446 0.568579C17.6865 -0.189526 16.4573 -0.189526 15.6992 0.568579L15.0283 1.23946L14.821 1.03209C13.8787 0.0897818 12.3509 0.0897807 11.4086 1.03209C11.3168 1.12384 11.2339 1.22135 11.1598 1.32347C10.2419 1.15363 9.25799 1.42312 8.54699 2.13412C7.40033 3.28078 7.40033 5.13988 8.54699 6.28654L9.26412 7.00367L7.025 9.24279L6.30782 8.52561C5.16116 7.37895 3.30205 7.37895 2.15539 8.52561C1.44438 9.23663 1.1749 10.2206 1.34476 11.1385C1.24265 11.2125 1.14515 11.2955 1.05341 11.3872C0.111101 12.3295 0.111103 13.8573 1.05341 14.7996L1.2608 15.007L0.568579 15.6992C-0.189526 16.4573 -0.189526 17.6865 0.568579 18.4446C1.32668 19.2027 2.55582 19.2027 3.31392 18.4446L4.00614 17.7523L4.21347 17.9597C5.15578 18.902 6.68357 18.902 7.62589 17.9597C7.71764 17.8679 7.80056 17.7704 7.8746 17.6683C8.7925 17.8381 9.77644 17.5687 10.4874 16.8577C11.6341 15.711 11.6341 13.8519 10.4874 12.7052L9.77034 11.9881L12.0095 9.74902L12.7266 10.4662C13.8733 11.6128 15.7324 11.6128 16.879 10.4662C17.59 9.75515 17.8595 8.77118 17.6897 7.85327C17.7918 7.77924 17.8893 7.69631 17.981 7.60457C18.9233 6.66225 18.9233 5.13446 17.981 4.19215L17.7737 3.9848L18.4446 3.31392C19.2027 2.55582 19.2027 1.32668 18.4446 0.568579ZM16.713 2.92414L16.089 2.30012L16.7599 1.62924C16.9322 1.45692 17.2116 1.45692 17.3839 1.62924C17.5562 1.80156 17.5562 2.08094 17.3839 2.25326L16.713 2.92414ZM10.9488 8.68836L8.70968 10.9275L8.08566 10.3035L10.3248 8.06433L10.9488 8.68836ZM2.94548 16.6917L2.25326 17.3839C2.08094 17.5562 1.80156 17.5562 1.62924 17.3839C1.45692 17.2116 1.45692 16.9322 1.62924 16.7599L2.32146 16.0677L2.94548 16.6917ZM12.4692 2.09275C12.8257 1.73623 13.4038 1.73623 13.7603 2.09275L16.9204 5.25281C17.2769 5.60934 17.2769 6.18738 16.9204 6.54391C16.8142 6.65007 16.6903 6.72358 16.5589 6.76636C16.3555 6.83257 16.1902 6.98242 16.1043 7.17824C16.0184 7.37406 16.0201 7.59724 16.1091 7.79167C16.3523 8.3228 16.2539 8.96997 15.8184 9.4055C15.2575 9.96637 14.3481 9.96637 13.7873 9.4055L9.60765 5.22588C9.04678 4.66501 9.04678 3.75565 9.60765 3.19478C10.0432 2.75926 10.6903 2.66089 11.2215 2.904C11.4159 2.993 11.6391 2.99477 11.8349 2.90888C12.0307 2.82298 12.1806 2.65758 12.2468 2.45426C12.2895 2.32287 12.3631 2.19892 12.4692 2.09275ZM3.21605 9.58627C3.77693 9.0254 4.68629 9.0254 5.24716 9.58627L9.42678 13.7659C9.98765 14.3268 9.98765 15.2361 9.42678 15.797C8.99126 16.2325 8.3441 16.3309 7.81297 16.0878C7.61854 15.9988 7.39537 15.997 7.19955 16.0829C7.00373 16.1688 6.85389 16.3342 6.78768 16.5375C6.7449 16.6689 6.67139 16.7929 6.56523 16.899C6.2087 17.2555 5.63066 17.2555 5.27413 16.899L2.11407 13.739C1.75755 13.3824 1.75755 12.8044 2.11407 12.4479C2.22023 12.3417 2.34418 12.2682 2.47556 12.2254C2.67889 12.1592 2.84428 12.0094 2.93017 11.8135C3.01607 11.6177 3.01429 11.3945 2.92529 11.2001C2.68216 10.669 2.78053 10.0218 3.21605 9.58627Z"
      fill="#298EE6"
    />
  </svg>
)

const PoiLeisureIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M2.00244 4.70455V9C2.00244 12.3137 4.68873 15 8.00244 15C8.10042 15 8.19784 14.9977 8.29467 14.993C8.55723 15.8766 8.98958 16.6872 9.5539 17.3868L7.22374 19.7156C6.93075 20.0084 6.93061 20.4833 7.22342 20.7763C7.51622 21.0692 7.99109 21.0694 8.28408 20.7766L10.6146 18.4474C11.8152 19.4154 13.3421 19.9949 15.0044 19.9949C18.8696 19.9949 22.0031 16.8615 22.0031 12.9962V7.74756C22.0031 6.78106 21.2196 5.99756 20.2531 5.99756L15.0044 5.99756C14.4209 5.99756 13.8541 6.06896 13.3123 6.2035C12.3069 4.29847 10.3063 3 8.00244 3H3.70699C2.76559 3 2.00244 3.76315 2.00244 4.70455ZM11.6835 17.3792L15.7801 13.2851C16.0731 12.9923 16.0732 12.5174 15.7804 12.2244C15.4876 11.9314 15.0128 11.9313 14.7198 12.2241L10.6226 16.3188C9.92169 15.3958 9.50569 14.2446 9.50569 12.9962C9.50569 9.9594 11.9675 7.49756 15.0044 7.49756H20.2531C20.3911 7.49756 20.5031 7.60949 20.5031 7.74756V12.9962C20.5031 16.0331 18.0412 18.4949 15.0044 18.4949C13.7567 18.4949 12.6062 18.0794 11.6835 17.3792ZM8.00244 4.5C9.65903 4.5 11.1065 5.39514 11.8877 6.72812C10.7891 7.27543 9.85464 8.10307 9.17802 9.11737L7.28032 7.21967C6.98743 6.92678 6.51255 6.92678 6.21966 7.21967C5.92677 7.51256 5.92677 7.98744 6.21966 8.28033L8.45718 10.5179C8.1654 11.2883 8.00569 12.1236 8.00569 12.9962C8.00569 13.1656 8.01171 13.3336 8.02354 13.5L8.00244 13.5C5.51716 13.5 3.50244 11.4853 3.50244 9L3.50244 4.70455C3.50244 4.59158 3.59402 4.5 3.70699 4.5L8.00244 4.5Z"
      fill="#298EE6"
    />
  </svg>
)

const POI_ICON_MAP: Record<string, React.FC> = {
  'Endereco de trabalho': PoiWorkIcon,
  'Centros de estudos': PoiStudyIcon,
  'Academia e Cuidados': PoiGymIcon,
  'Lazer e Cultura': PoiLeisureIcon,
}

/* ── Profile list three-dots dropdown ── */
function ProfileListDropdown({
  onViewFavorites,
  onEditName,
  onClose,
}: {
  onViewFavorites: () => void
  onEditName: () => void
  onClose: () => void
}) {
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-[0px_4px_24px_rgba(0,0,0,0.12)] border border-[#f2f2f2] py-1.5 w-56 z-50"
    >
      <button
        type="button"
        onClick={onViewFavorites}
        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-[#f2f2f2] transition-colors text-left"
      >
        <Heart24Regular className="size-5 text-[#595959]" />
        <span className="font-manrope text-sm text-[#1a1a1a]">
          Ver imoveis favoritos
        </span>
      </button>
      <button
        type="button"
        onClick={onEditName}
        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-[#f2f2f2] transition-colors text-left"
      >
        <Edit24Regular className="size-5 text-[#595959]" />
        <span className="font-manrope text-sm text-[#1a1a1a]">
          Editar nome da lista
        </span>
      </button>
    </div>
  )
}

/* ── Rename list modal ── */
function RenameListModal({
  isOpen,
  onClose,
  onSave,
  currentName,
}: {
  isOpen: boolean
  onClose: () => void
  onSave: (name: string) => void
  currentName: string
}) {
  const [name, setName] = useState(currentName)
  const MAX_CHARS = 50

  useEffect(() => {
    if (isOpen) setName(currentName)
  }, [isOpen, currentName])

  if (!isOpen) return null

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave(trimmed)
  }

  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="absolute inset-0 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl w-full max-w-[480px] p-8 shadow-2xl relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 6l12 12M18 6l-12 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <h2 className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a] mb-6">
            Editar nome da lista
          </h2>

          <div className="border border-[#e8e8e8] rounded-xl px-4 py-3 mb-1 focus-within:border-[#298ee6] transition-colors">
            <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
              Nome da lista
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                if (e.target.value.length <= MAX_CHARS) setName(e.target.value)
              }}
              placeholder="Casas na praia"
              className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave()
              }}
            />
          </div>
          <p className="font-manrope text-[10px] text-[#b0b0b0] mb-8">
            Maximo de {MAX_CHARS} caracteres
          </p>

          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="font-manrope text-sm font-semibold text-[#298ee6] hover:opacity-80 transition-opacity"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main profile content ── */
function ProfileContent() {
  const router = useRouter()
  const { name: assistantName } = defaultAssistantIdentity()
  const {
    userData,
    familyData,
    pointsOfInterest,
    profilePercentage,
    avatarUrl,
    setAvatarUrl,
  } = useProfile()

  const { lists, createList, renameList, setDefaultList } = useFavorites()

  const [myDataOpen, setMyDataOpen] = useState(false)
  const [familyOpen, setFamilyOpen] = useState(false)
  const [poisOpen, setPoisOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)

  // Favorites list modals
  const [selectListOpen, setSelectListOpen] = useState(false)
  const [createListOpen, setCreateListOpen] = useState(false)

  // Three dots dropdown
  const [dropdownListId, setDropdownListId] = useState<string | null>(null)

  // Rename modal
  const [renameModal, setRenameModal] = useState<{
    open: boolean
    listId: string
    name: string
  }>({
    open: false,
    listId: '',
    name: '',
  })

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const showSuccess = useCallback(
    (msg: string) => setToast({ type: 'success', message: msg }),
    [],
  )
  const showError = useCallback(
    (msg: string) => setToast({ type: 'error', message: msg }),
    [],
  )

  /* ── Family summary — each line as { text, detail? } ── */
  const familySummary = (() => {
    const parts: { text: string; detail?: string }[] = []
    const safeNum = (v: unknown) => Number(v) || 0

    /** Parse "R$ 10.000,00" → 10000 */
    const parseBRL = (s: string): number => {
      if (!s) return 0
      // Remove R$, dots (thousands), replace comma with dot
      const clean = s
        .replace(/R\$\s?/g, '')
        .replace(/\./g, '')
        .replace(',', '.')
      return Number.parseFloat(clean) || 0
    }

    /** Format number → "R$ 10.000" */
    const fmtBRL = (n: number): string => {
      if (n <= 0) return ''
      return n.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
    }

    // Estado civil
    if (familyData.maritalStatus) {
      parts.push({ text: `${familyData.maritalStatus},` })
    }

    // Filhos — checkbox marcada = tem filhos, não marcada + estado civil preenchido = sem filhos
    if (familyData.hasChildren === true) {
      const c = safeNum(familyData.childrenCount)
      parts.push({ text: c > 0 ? `Tem ${c} filhos,` : 'Tem filhos,' })
    } else if (familyData.maritalStatus) {
      parts.push({ text: 'Sem filhos atualmente,' })
    }

    // Quer ter filhos
    if (familyData.wantsChildren === true) {
      const c = safeNum(familyData.wantsChildrenCount)
      parts.push({
        text: c > 0 ? `Planeja ter ${c} filhos,` : 'Planeja ter filhos,',
      })
    }

    // Pets
    if (familyData.hasPets === true) {
      const c = safeNum(familyData.petsCount)
      parts.push({ text: c > 0 ? `Possui ${c} pets` : 'Possui pets' })
    }
    if (familyData.wantsPets === true) {
      const c = safeNum(familyData.wantsPetsCount)
      parts.push({ text: c > 0 ? `Quer ter ${c} pets` : 'Quer ter pets' })
    }

    // Renda — parse, sum if both, display formatted
    const myIncome = parseBRL(familyData.income)
    const spouseIncome = parseBRL(familyData.spouseIncome)
    if (myIncome > 0 && spouseIncome > 0) {
      const total = myIncome + spouseIncome
      parts.push({ text: `${fmtBRL(total)} mes`, detail: '(Casal)' })
    } else if (myIncome > 0) {
      parts.push({ text: `${fmtBRL(myIncome)} mes` })
    } else if (spouseIncome > 0) {
      parts.push({ text: `${fmtBRL(spouseIncome)} mes`, detail: '(Conjuge)' })
    }

    // Esquema de trabalho
    if (familyData.workModel) {
      parts.push({ text: familyData.workModel, detail: '(Voce)' })
    }
    if (familyData.spouseWorkModel) {
      parts.push({ text: familyData.spouseWorkModel, detail: '(Conjuge)' })
    }

    // Regime — simplified labels
    if (familyData.workRegime) {
      let label = familyData.workRegime
      if (label.includes('CLT')) label = 'CLT'
      else if (label.includes('Autonomo')) label = 'Autonomo'
      const hasBoth = !!familyData.spouseWorkRegime
      parts.push({ text: label, detail: hasBoth ? '(Casal)' : undefined })
    }

    return parts
  })()

  const hasFamilyData = familySummary.length > 0

  /* ── List helpers ── */
  const getListImages = (listId: string) => {
    const list = lists.find((l) => l.id === listId)
    if (!list) return []
    return list.propertyIds
      .map((id) => MOCK_PROPERTIES.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 4)
      .map((p) => p!.image)
  }

  const handleSelectList = (listId: string) => {
    setSelectListOpen(false)
    setDefaultList(listId)
    showSuccess('Lista selecionada com sucesso!')
  }

  const handleCreateNewList = () => {
    setSelectListOpen(false)
    setCreateListOpen(true)
  }

  const handleSaveNewList = (name: string) => {
    createList(name)
    setCreateListOpen(false)
    showSuccess(`Lista "${name}" criada com sucesso!`)
  }

  const handleRenameList = (name: string) => {
    renameList(renameModal.listId, name)
    setRenameModal({ open: false, listId: '', name: '' })
    showSuccess('Nome da lista atualizado!')
  }

  const handleViewFavorites = (listId: string) => {
    setDropdownListId(null)
    router.push(`/favoritos?list=${listId}`)
  }

  const handleEditListName = (listId: string, currentName: string) => {
    setDropdownListId(null)
    setRenameModal({ open: true, listId, name: currentName })
  }

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 mb-4 text-sm font-manrope">
          <Link
            href="/"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Inicio
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <span className="text-[#1a1a1a] font-medium">Meu perfil</span>
        </nav>

        {/* Header */}
        <div className="flex items-center gap-4 mb-2">
          <div className="relative w-14 h-14 flex-shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                stroke="#f2f2f2"
                strokeWidth="3"
              />
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                stroke="#298ee6"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 24}`}
                strokeDashoffset={`${2 * Math.PI * 24 * (1 - profilePercentage / 100)}`}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-manrope text-xs font-bold text-[#298ee6]">
              {profilePercentage}%
            </span>
          </div>
          <div>
            <h1 className="font-manrope text-2xl sm:text-3xl font-bold text-[#1a1a1a]">
              Seu perfil
            </h1>
            <p className="font-manrope text-sm text-[#808080]">
              Ao completar seu perfil, fica mais facil da {assistantName} te
              ajudar a encontrar seu proximo imovel.
            </p>
          </div>
        </div>

        {/* ═══ 3-column grid ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          {/* ── Column 1: Meus dados ── */}
          <div className="bg-white border border-[#f2f2f2] rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-manrope text-xl font-bold text-[#1a1a1a]">
                Meus dados
              </h2>
              <EditButton onClick={() => setMyDataOpen(true)} />
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-1">
                {/* Nome */}
                <div className="mb-4">
                  <p className="font-manrope text-xs text-[#808080]">Nome</p>
                  <p className="font-manrope text-base font-medium text-[#1a1a1a]">
                    {userData.name || '—'}
                  </p>
                </div>

                {/* Celular */}
                <div className="mb-4">
                  <p className="font-manrope text-xs text-[#808080]">Celular</p>
                  <p className="font-manrope text-base font-medium text-[#1a1a1a]">
                    {userData.phone || '—'}
                  </p>
                </div>

                {/* E-mail — always shown (comes from signup) */}
                {userData.email ? (
                  <div className="mb-4">
                    <p className="font-manrope text-xs text-[#808080]">
                      E-mail
                    </p>
                    <p className="font-manrope text-base font-medium text-[#1a1a1a]">
                      {userData.email}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMyDataOpen(true)}
                    className="flex items-center gap-2 text-[#298ee6] font-manrope text-sm font-semibold hover:underline mb-4"
                  >
                    <Add16Regular className="w-4 h-4" />
                    E-mail
                  </button>
                )}

                {/* CPF — NOT collected at signup, show as + CPF when empty, LAST field */}
                {userData.cpf ? (
                  <div>
                    <p className="font-manrope text-xs text-[#808080]">CPF</p>
                    <p className="font-manrope text-base font-medium text-[#1a1a1a]">
                      {userData.cpf}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMyDataOpen(true)}
                    className="flex items-center gap-2 text-[#298ee6] font-manrope text-sm font-semibold hover:underline"
                  >
                    <Add16Regular className="w-4 h-4" />
                    CPF
                  </button>
                )}
              </div>

              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 rounded-full bg-[#f0f7ff] flex items-center justify-center overflow-hidden">
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAvatarOpen(true)}
                  className="absolute -bottom-0.5 -right-0.5 w-7 h-7 bg-white border border-[#d8d8d8] rounded-full flex items-center justify-center text-[#808080] hover:text-[#298ee6] transition-colors"
                >
                  <Edit20Regular className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* ── Column 2: Familia e renda ── */}
          <div className="bg-white border border-[#f2f2f2] rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-manrope text-xl font-bold text-[#1a1a1a]">
                Familia e renda
              </h2>
              <EditButton onClick={() => setFamilyOpen(true)} />
            </div>

            {hasFamilyData ? (
              <div className="flex flex-col gap-4">
                {familySummary.map((line, i) => (
                  <p
                    key={i}
                    className="font-manrope text-base font-bold text-[#1a1a1a] leading-5"
                  >
                    {line.text}
                    {line.detail && (
                      <span className="text-[#808080] font-normal text-sm ml-1.5">
                        {line.detail}
                      </span>
                    )}
                  </p>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <div className="w-16 h-16 rounded-full bg-[#f2f2f2] flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"
                      stroke="#d8d8d8"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="9"
                      cy="7"
                      r="4"
                      stroke="#d8d8d8"
                      strokeWidth="2"
                    />
                    <path
                      d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
                      stroke="#d8d8d8"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <p className="font-manrope text-sm text-[#808080] text-center">
                  Clique no icone de edicao para preencher
                </p>
              </div>
            )}
          </div>

          {/* ── Column 3: Pontos de interesse + Perfis ── */}
          <div className="flex flex-col gap-6">
            {/* ─── Pontos de interesse ─── */}
            <div className="bg-white border border-[#f2f2f2] rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-manrope text-xl font-bold text-[#1a1a1a]">
                  Pontos de interesse
                </h2>
                <EditButton onClick={() => setPoisOpen(true)} />
              </div>

              {pointsOfInterest.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {pointsOfInterest.map((poi) => {
                    const IconComp = POI_ICON_MAP[poi.category]
                    return (
                      <button
                        key={poi.id}
                        type="button"
                        onClick={() => setPoisOpen(true)}
                        className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
                      >
                        <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                          {IconComp ? (
                            <IconComp />
                          ) : (
                            <svg
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#298ee6"
                              strokeWidth="1.8"
                            >
                              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
                            </svg>
                          )}
                        </div>
                        <span className="font-manrope text-sm font-bold text-[#298ee6]">
                          {poi.label}
                        </span>
                      </button>
                    )
                  })}

                  {/* Show remaining empty categories */}
                  {[
                    'Endereco de trabalho',
                    'Centros de estudos',
                    'Academia e Cuidados',
                    'Lazer e Cultura',
                  ]
                    .filter(
                      (cat) =>
                        !pointsOfInterest.some((p) => p.category === cat),
                    )
                    .map((cat) => {
                      const IconComp = POI_ICON_MAP[cat]
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPoisOpen(true)}
                          className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
                        >
                          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                            {IconComp ? <IconComp /> : null}
                          </div>
                          <span className="font-manrope text-sm font-bold text-[#298ee6]">
                            {cat}
                          </span>
                        </button>
                      )
                    })}
                </div>
              ) : (
                /* Empty state — blue line icons with blue text */
                <div className="flex flex-col gap-3">
                  {[
                    'Endereco de trabalho',
                    'Centros de estudos',
                    'Academia e Cuidados',
                    'Lazer e Cultura',
                  ].map((cat) => {
                    const IconComp = POI_ICON_MAP[cat]
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPoisOpen(true)}
                        className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
                      >
                        <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                          {IconComp ? <IconComp /> : null}
                        </div>
                        <span className="font-manrope text-sm font-bold text-[#298ee6]">
                          {cat}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* ─── Perfis de imoveis (from FavoritesContext lists) ─── */}
            <div className="bg-white border border-[#f2f2f2] rounded-2xl p-6 shadow-sm">
              <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-4">
                Perfis de imoveis
              </h2>

              <div className="flex flex-col gap-3">
                {lists.map((list) => {
                  const images = getListImages(list.id)
                  return (
                    <div
                      key={list.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#f2f2f2] relative"
                    >
                      {/* Thumbnail */}
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#f2f2f2] flex-shrink-0">
                        {images.length > 0 ? (
                          <img
                            src={images[0]}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Heart24Regular className="size-5 text-[#d8d8d8]" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-manrope text-sm font-semibold text-[#1a1a1a] truncate">
                          {list.name}
                        </p>
                        <p className="font-manrope text-xs text-[#808080]">
                          {list.propertyIds.length}{' '}
                          {list.propertyIds.length === 1 ? 'imovel' : 'imoveis'}
                        </p>
                      </div>

                      {/* Three dots */}
                      <div className="relative flex-shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setDropdownListId(
                              dropdownListId === list.id ? null : list.id,
                            )
                          }
                          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] transition-colors text-[#808080]"
                        >
                          <MoreHorizontal24Regular className="w-5 h-5" />
                        </button>

                        {dropdownListId === list.id && (
                          <ProfileListDropdown
                            onViewFavorites={() => handleViewFavorites(list.id)}
                            onEditName={() =>
                              handleEditListName(list.id, list.name)
                            }
                            onClose={() => setDropdownListId(null)}
                          />
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Criar lista — opens SelectListModal */}
                <button
                  type="button"
                  onClick={() => setSelectListOpen(true)}
                  className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-[#298ee6] text-[#298ee6] font-manrope text-sm font-semibold hover:bg-[#f0f7ff] transition-colors"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path
                      d="M4 10h12M10 4v12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Criar lista
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ Modals ═══ */}
      <MyDataModal
        isOpen={myDataOpen}
        onClose={() => setMyDataOpen(false)}
        onSuccess={() => showSuccess('Alteracoes realizadas com sucesso.')}
        onError={() => showError('Campos obrigatorios nao preenchidos.')}
      />
      <FamilyIncomeModal
        isOpen={familyOpen}
        onClose={() => setFamilyOpen(false)}
        onSuccess={() => showSuccess('Alteracoes realizadas com sucesso.')}
      />
      <PointsOfInterestModal
        isOpen={poisOpen}
        onClose={() => setPoisOpen(false)}
        onSuccess={() => showSuccess('Ponto de interesse salvo.')}
      />
      <AvatarEditModal
        isOpen={avatarOpen}
        currentAvatar={avatarUrl}
        onClose={() => setAvatarOpen(false)}
        onSave={(dataUrl) => {
          setAvatarUrl(dataUrl)
          showSuccess('Foto atualizada com sucesso.')
        }}
      />

      {/* Select list modal */}
      <SelectListModal
        isOpen={selectListOpen}
        onClose={() => setSelectListOpen(false)}
        onSelectList={handleSelectList}
        onCreateNew={handleCreateNewList}
      />

      {/* Create list modal */}
      <CreateListModal
        isOpen={createListOpen}
        onClose={() => setCreateListOpen(false)}
        onSave={handleSaveNewList}
      />

      {/* Rename list modal */}
      <RenameListModal
        isOpen={renameModal.open}
        onClose={() => setRenameModal({ open: false, listId: '', name: '' })}
        onSave={handleRenameList}
        currentName={renameModal.name}
      />

      {/* Toast */}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </MainLayout>
  )
}

/* ── ProfileProvider is now global (in providers.tsx) ── */
export function ProfilePage() {
  return <ProfileContent />
}
