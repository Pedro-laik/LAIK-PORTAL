import { SignInUsecase, setupSignInUsecase } from '@/domain/usecases'
import { makeHttpClientAdapter } from '@/main/factories/infra'

export const makeSignInUsecaseFactory = (): SignInUsecase => {
  return setupSignInUsecase(makeHttpClientAdapter())
}
