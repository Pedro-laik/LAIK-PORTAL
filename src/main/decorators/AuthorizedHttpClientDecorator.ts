import { UnauthorizedError } from '@/domain/errors'
import {
  HttpClient,
  HttpRequest,
  HttpResponse,
  Storage,
} from '@/domain/gateways'
import { IAuth } from '@/domain/models'

export class AuthorizedHttpClientDecorator implements HttpClient {
  constructor(
    private readonly storage: Storage<IAuth>,
    private readonly httpClient: HttpClient,
  ) {
    this.storage = storage
    this.httpClient = httpClient
  }

  async request<Body = unknown, Response = unknown>(
    data: HttpRequest<Body>,
  ): Promise<HttpResponse<Response>> {
    const auth = this.storage.get()
    const urlParams = new URLSearchParams(window.location.search)
    const urlToken = urlParams.get('auth')

    if (auth || urlToken) {
      const accessToken = urlToken || (auth ? auth.accessToken : undefined)

      Object.assign(data, {
        headers: Object.assign(data.headers || {}, {
          Authorization: `Bearer ${accessToken}`,
        }),
      })

      return this.httpClient.request(data)
    }

    throw new UnauthorizedError()
  }
}
