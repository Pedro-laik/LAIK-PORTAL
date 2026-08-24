import type { IProperty, IPropertySearchParams, IPropertySearchResult } from '@/domain/models'

export interface PropertyGateway {
  searchProperties(params: IPropertySearchParams): Promise<IPropertySearchResult>
  getPropertyById(id: string): Promise<IProperty | null>
}
