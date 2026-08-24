import { Storage } from '@/domain/gateways'
import { SessionStorageAdapter } from '@/infra/gateways'

export const makeStorageAdapter = <Value>(
  entryName: string,
): Storage<Value> => {
  return new SessionStorageAdapter<Value>(entryName)
}
