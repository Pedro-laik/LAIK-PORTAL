type Input = { visitId: string }
type Output = { success: boolean }
export type CancelVisitUsecase = (input: Input) => Promise<Output>

type CancelVisitGateway = {
  cancelVisit: (visitId: string) => Promise<{ success: boolean }>
}

type Setup = (gateway: CancelVisitGateway) => CancelVisitUsecase

export const setupCancelVisitUsecase: Setup =
  (gateway) =>
  async ({ visitId }) => {
    return gateway.cancelVisit(visitId)
  }
