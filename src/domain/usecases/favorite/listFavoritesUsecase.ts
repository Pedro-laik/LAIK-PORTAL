import type { IProperty } from '@/domain/models'

type Output = IProperty[]
export type ListFavoritesUsecase = () => Promise<Output>

type ListFavoritesGateway = {
  listFavorites: () => Promise<IProperty[]>
}

type Setup = (gateway: ListFavoritesGateway) => ListFavoritesUsecase

export const setupListFavoritesUsecase: Setup =
  (gateway) =>
  async () => {
    return gateway.listFavorites()
  }
