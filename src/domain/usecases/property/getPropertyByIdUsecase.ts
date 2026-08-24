import type { IProperty } from '@/domain/models'

type Input = { id: string }
type Output = IProperty
export type GetPropertyByIdUsecase = (input: Input) => Promise<Output>

type GetPropertyByIdGateway = {
  getPropertyById: (id: string) => Promise<IProperty>
}

type Setup = (gateway: GetPropertyByIdGateway) => GetPropertyByIdUsecase

export const setupGetPropertyByIdUsecase: Setup =
  (gateway) =>
  async ({ id }) => {
    return gateway.getPropertyById(id)
  }
