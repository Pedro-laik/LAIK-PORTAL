import type { IProperty } from './property'
import type { IAgent } from './agent'

export type VisitStatus = 'agendada' | 'confirmada' | 'realizada' | 'cancelada'

export interface IVisit {
  id: string
  property: IProperty
  agent: IAgent
  date: string
  time: string
  status: VisitStatus
  notes?: string
  tourId?: string
  createdAt: string
}

export interface ITour {
  id: string
  name: string
  date: string
  time: string
  visitIds: string[]
}
