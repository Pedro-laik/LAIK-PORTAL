import type { IVisit, VisitStatus } from '@/domain/models'

type Input = { status?: VisitStatus }
type Output = IVisit[]
export type ListVisitsUsecase = (input: Input) => Promise<Output>

type ListVisitsGateway = {
  listVisits: (status?: VisitStatus) => Promise<IVisit[]>
}

type Setup = (gateway: ListVisitsGateway) => ListVisitsUsecase

export const setupListVisitsUsecase: Setup =
  (gateway) =>
  async ({ status }) => {
    return gateway.listVisits(status)
  }
