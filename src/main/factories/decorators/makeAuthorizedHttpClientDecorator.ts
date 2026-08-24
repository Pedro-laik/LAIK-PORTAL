import { HttpClient } from '@/domain/gateways'
import { AuthorizedHttpClientDecorator } from '@/main/decorators'

import { makeHttpClientAdapter, makeStorageAdapter } from '../infra'

export const makeAuthorizedHttpClientDecorator = (
  baseUrl?: string,
): HttpClient => {
  return new AuthorizedHttpClientDecorator(
    makeStorageAdapter('auth'),
    makeHttpClientAdapter(baseUrl),
  )
}
