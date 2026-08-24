'use client'

import { useEffect, useState } from 'react'

/**
 * Bairros do filtro, vindos do catálogo real (`/api/bairros`) em vez de lista
 * fixa no código (pedido Abyara 04/08/2026 — Ygor). Produto novo em bairro novo
 * passa a aparecer sozinho.
 *
 * Enquanto a resposta não chega — ou se o SDR estiver fora —, devolve
 * `FALLBACK_NEIGHBORHOODS` pra o filtro nunca aparecer vazio. O fallback é a lista
 * dos bairros com mais estoque, todos com imóvel de verdade na carteira.
 */
export interface NeighborhoodOption {
  value: string
  label: string
}

export const FALLBACK_NEIGHBORHOODS: string[] = [
  'Moema',
  'Santa Cecília',
  'Pinheiros',
  'Vila Mariana',
  'Paraíso',
  'Vila Madalena',
  'Bela Vista',
  'Campo Belo',
  'Jardins',
  'Consolação',
]

interface BairrosResponse {
  items?: { nome?: unknown; emps?: unknown }[]
}

/** Cache no módulo: a home e a busca pedem a mesma lista na mesma navegação. */
let memo: string[] | null = null
let pending: Promise<string[]> | null = null

async function loadNeighborhoods(): Promise<string[]> {
  if (memo) return memo
  if (pending) return pending

  pending = fetch('/api/bairros')
    .then((res) => (res.ok ? res.json() : null))
    .then((data: BairrosResponse | null) => {
      const nomes = (data?.items ?? [])
        .map((i) => (typeof i.nome === 'string' ? i.nome.trim() : ''))
        .filter(Boolean)

      if (nomes.length === 0) return FALLBACK_NEIGHBORHOODS
      memo = nomes
      return nomes
    })
    .catch(() => FALLBACK_NEIGHBORHOODS)
    .finally(() => {
      pending = null
    })

  return pending
}

export function useNeighborhoods(): {
  neighborhoods: string[]
  options: NeighborhoodOption[]
  loading: boolean
} {
  const [neighborhoods, setNeighborhoods] = useState<string[]>(
    memo ?? FALLBACK_NEIGHBORHOODS,
  )
  const [loading, setLoading] = useState(!memo)

  useEffect(() => {
    if (memo) return
    let cancelled = false

    loadNeighborhoods()
      .then((nomes) => {
        if (cancelled) return
        memo = nomes
        setNeighborhoods(nomes)
      })
      .catch(() => {
        // Mantém o fallback — filtro vazio seria pior que uma lista curta.
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return {
    neighborhoods,
    options: neighborhoods.map((n) => ({ value: n, label: n })),
    loading,
  }
}
