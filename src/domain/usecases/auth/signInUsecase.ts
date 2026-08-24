import { ForbiddenError, ServerError, UnauthorizedError } from '@/domain/errors'
import { HttpClient, HttpError } from '@/domain/gateways'
import { IAuth } from '@/domain/models'

type Input = { accessToken: string }
type Output = IAuth
export type SignInUsecase = (input: Input) => Promise<Output>

type Setup = (httpClient: HttpClient) => SignInUsecase

export const setupSignInUsecase: Setup =
  (httpClient) =>
  async ({ accessToken }) => {
    try {
      const { data } = await httpClient.request<Input, Output>({
        method: 'post',
        url: 'sign-in',
        headers: {
          Authorization: accessToken,
        },
      })

      return data
    } catch (err: unknown) {
      const error = err as HttpError
      if (error.status === 401) {
        throw new UnauthorizedError()
      } else if (error.status === 403) {
        throw new ForbiddenError()
      }
      throw new ServerError(error.message)
    }
  }
