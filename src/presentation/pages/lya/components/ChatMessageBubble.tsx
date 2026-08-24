import type { IChatMessage } from '@/domain/models/chat'
import type { IProperty } from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import { LyaAvatar } from './LyaAvatar'
import { PropertyRecommendationCard } from './PropertyRecommendationCard'

interface ChatMessageBubbleProps {
  message: IChatMessage
}

const formatTimestamp = (timestamp: string): string => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getPropertiesByIds = (ids: string[]): IProperty[] => {
  return MOCK_PROPERTIES.filter((p) => ids.includes(p.id))
}

export const ChatMessageBubble = ({ message }: ChatMessageBubbleProps) => {
  const isUser = message.role === 'user'
  const properties = message.propertyIds
    ? getPropertiesByIds(message.propertyIds)
    : []

  return (
    <div
      className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && <LyaAvatar size="sm" />}

      <div
        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[75%]`}
      >
        <div
          className={`px-4 py-3 ${
            isUser
              ? 'bg-[#298ee6] text-white rounded-2xl rounded-br-md'
              : 'bg-[#f2f2f2] text-[#1a1a1a] rounded-2xl rounded-bl-md'
          }`}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        </div>

        {properties.length > 0 && (
          <div className="flex flex-col gap-2 mt-2 w-full">
            {properties.map((property) => (
              <PropertyRecommendationCard
                key={property.id}
                property={property}
              />
            ))}
          </div>
        )}

        <span className="text-[10px] text-[#808080] mt-1 px-1">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
    </div>
  )
}
