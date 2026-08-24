'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown20Regular, ChevronUp20Regular } from '@fluentui/react-icons'

interface PropertyDescriptionProps {
  description: string
}

export const PropertyDescription = ({ description }: PropertyDescriptionProps) => {
  const [expanded, setExpanded] = useState(false)
  const [isClamped, setIsClamped] = useState(false)
  const textRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = textRef.current
    if (el) {
      setIsClamped(el.scrollHeight > el.clientHeight)
    }
  }, [description])

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
        Descricao
      </h2>
      <p
        ref={textRef}
        className={`font-manrope text-sm text-[#595959] leading-relaxed ${
          expanded ? '' : 'line-clamp-3'
        }`}
      >
        {description}
      </p>
      {isClamped && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-[#298ee6] text-sm font-medium font-manrope hover:underline self-start"
        >
          {expanded ? (
            <>
              Ver menos <ChevronUp20Regular />
            </>
          ) : (
            <>
              Ver mais <ChevronDown20Regular />
            </>
          )}
        </button>
      )}
    </div>
  )
}
