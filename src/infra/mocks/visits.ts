import type { IVisit, ITour } from '@/domain/models'

import { MOCK_PROPERTIES } from './properties'
import { MOCK_AGENTS } from './agents'

export const MOCK_VISITS: IVisit[] = [
  {
    id: 'visit-1',
    property: MOCK_PROPERTIES[0],
    agent: MOCK_AGENTS[0],
    date: '2026-03-15',
    time: '13:00',
    status: 'agendada',
    notes: 'Cliente interessado em financiamento. Verificar condições do banco.',
    tourId: 'tour-1',
    createdAt: '2026-03-10T14:00:00Z',
  },
  {
    id: 'visit-2',
    property: MOCK_PROPERTIES[2],
    agent: MOCK_AGENTS[0],
    date: '2026-03-15',
    time: '14:00',
    status: 'confirmada',
    notes: 'Segunda visita. Cliente quer trazer o cônjuge para conhecer.',
    tourId: 'tour-1',
    createdAt: '2026-03-08T09:00:00Z',
  },
  {
    id: 'visit-3',
    property: MOCK_PROPERTIES[8],
    agent: MOCK_AGENTS[1],
    date: '2026-03-10',
    time: '11:00',
    status: 'realizada',
    notes: 'Cliente gostou muito do imóvel. Vai enviar proposta até sexta.',
    createdAt: '2026-03-05T16:00:00Z',
  },
  {
    id: 'visit-4',
    property: MOCK_PROPERTIES[5],
    agent: MOCK_AGENTS[3],
    date: '2026-03-08',
    time: '09:00',
    status: 'cancelada',
    notes: 'Cliente cancelou por motivos pessoais. Reagendar na próxima semana.',
    createdAt: '2026-03-03T10:30:00Z',
  },
  {
    id: 'visit-5',
    property: MOCK_PROPERTIES[14],
    agent: MOCK_AGENTS[0],
    date: '2026-03-18',
    time: '13:00',
    status: 'agendada',
    tourId: 'tour-2',
    createdAt: '2026-03-11T08:00:00Z',
  },
  {
    id: 'visit-6',
    property: MOCK_PROPERTIES[17],
    agent: MOCK_AGENTS[1],
    date: '2026-03-18',
    time: '14:00',
    status: 'confirmada',
    notes: 'Cliente vem com arquiteto para avaliar possibilidade de reforma.',
    tourId: 'tour-2',
    createdAt: '2026-03-09T11:00:00Z',
  },
]

export const MOCK_TOURS: ITour[] = [
  {
    id: 'tour-1',
    name: 'Casas de condomínio',
    date: '2026-03-15',
    time: '13:00',
    visitIds: ['visit-1', 'visit-2'],
  },
  {
    id: 'tour-2',
    name: 'Apartamentos zona sul',
    date: '2026-03-18',
    time: '13:00',
    visitIds: ['visit-5', 'visit-6'],
  },
]
