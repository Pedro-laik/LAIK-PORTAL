import type { IPropertySearchParams, IPropertySearchResult } from '@/domain/models'

type Input = IPropertySearchParams
type Output = IPropertySearchResult
export type SearchPropertiesUsecase = (input: Input) => Promise<Output>

type SearchPropertiesGateway = {
  searchProperties: (params: IPropertySearchParams) => Promise<IPropertySearchResult>
}

type Setup = (gateway: SearchPropertiesGateway) => SearchPropertiesUsecase

export const setupSearchPropertiesUsecase: Setup =
  (gateway) =>
  async (input) => {
    return gateway.searchProperties(input)
  }
