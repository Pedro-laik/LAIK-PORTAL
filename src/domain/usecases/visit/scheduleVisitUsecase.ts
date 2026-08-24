import type { IVisit } from '@/domain/models'

type Input = { propertyId: string; date: string; time: string }
type Output = IVisit
export type ScheduleVisitUsecase = (input: Input) => Promise<Output>

type ScheduleVisitGateway = {
  scheduleVisit: (propertyId: string, date: string, time: string) => Promise<IVisit>
}

type Setup = (gateway: ScheduleVisitGateway) => ScheduleVisitUsecase

export const setupScheduleVisitUsecase: Setup =
  (gateway) =>
  async ({ propertyId, date, time }) => {
    return gateway.scheduleVisit(propertyId, date, time)
  }
