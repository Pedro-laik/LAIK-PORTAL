import { HttpClient } from '@/domain/gateways'
import { AxiosHttpClientAdapter } from '@/infra/gateways'

export const makeHttpClientAdapter = (
  baseUrl = process.env.NEXT_PUBLIC_API_URL,
): HttpClient => {
  return new AxiosHttpClientAdapter(baseUrl)
}
