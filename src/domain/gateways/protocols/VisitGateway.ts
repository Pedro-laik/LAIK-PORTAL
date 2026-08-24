import type { IVisit } from '@/domain/models'

export interface VisitGateway {
  scheduleVisit(params: {
    propertyCode: string
    name: string
    phone: string
    email?: string
    date: string
    time: string
  }): Promise<{ success: boolean; visitId?: string }>
  cancelVisit(visitId: string): Promise<{ success: boolean }>
  listVisits(): Promise<IVisit[]>
}
