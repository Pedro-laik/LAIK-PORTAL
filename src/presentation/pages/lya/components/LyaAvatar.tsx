import { defaultAssistantIdentity } from '@/presentation/config/assistant'

interface LyaAvatarProps {
  size?: 'sm' | 'md' | 'lg'
}

const pxMap = {
  sm: 32,
  md: 48,
  lg: 80,
} as const

const sizeMap = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
} as const

export const LyaAvatar = ({ size = 'md' }: LyaAvatarProps) => {
  const { name, avatarSrc } = defaultAssistantIdentity()
  return (
    <img
      src={avatarSrc}
      alt={name}
      className={`${sizeMap[size]} rounded-full object-cover flex-shrink-0`}
      draggable={false}
    />
  )
}
