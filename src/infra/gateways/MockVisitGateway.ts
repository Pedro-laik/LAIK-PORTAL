import type { IVisit, VisitStatus } from '@/domain/models'
import { MOCK_VISITS } from '@/infra/mocks/visits'
import { MOCK_PROPERTIES } from '@/infra/mocks/properties'
import { MOCK_AGENTS } from '@/infra/mocks/agents'

export class MockVisitGateway {
  private visits: IVisit[] = [...MOCK_VISITS]

  async listVisits(status?: VisitStatus): Promise<IVisit[]> {
    if (status) {
      return this.visits.filter((v) => v.status === status)
    }
    return [...this.visits]
  }

  async scheduleVisit(propertyId: string, date: string, time: string): Promise<IVisit> {
    const property = MOCK_PROPERTIES.find((p) => p.id === propertyId)
    if (!property) {
      throw new Error(`Property with id "${propertyId}" not found`)
    }

    const agent = MOCK_AGENTS.find((a) => a.id === property.agentId) ?? MOCK_AGENTS[0]

    const newVisit: IVisit = {
      id: `visit-${Date.now()}`,
      property,
      agent,
      date,
      time,
      status: 'agendada',
      createdAt: new Date().toISOString(),
    }

    this.visits.push(newVisit)
    return newVisit
  }

  async cancelVisit(visitId: string): Promise<{ success: boolean }> {
    const visit = this.visits.find((v) => v.id === visitId)
    if (!visit) {
      return { success: false }
    }

    visit.status = 'cancelada'
    return { success: true }
  }
}
