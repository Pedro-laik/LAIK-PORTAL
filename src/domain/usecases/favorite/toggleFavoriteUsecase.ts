type Input = { propertyId: string }
type Output = { isFavorite: boolean }
export type ToggleFavoriteUsecase = (input: Input) => Promise<Output>

type ToggleFavoriteGateway = {
  toggleFavorite: (propertyId: string) => Promise<{ isFavorite: boolean }>
}

type Setup = (gateway: ToggleFavoriteGateway) => ToggleFavoriteUsecase

export const setupToggleFavoriteUsecase: Setup =
  (gateway) =>
  async ({ propertyId }) => {
    return gateway.toggleFavorite(propertyId)
  }
