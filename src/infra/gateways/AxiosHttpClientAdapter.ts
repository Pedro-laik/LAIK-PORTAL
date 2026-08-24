import axios from 'axios'

import { HttpClient, HttpRequest, HttpResponse } from '@/domain/gateways'

export class AxiosHttpClientAdapter implements HttpClient {
  constructor(private readonly baseUrl = '') {}

  async request<Body = unknown, Response = unknown>(
    data: HttpRequest<Body>,
  ): Promise<HttpResponse<Response>> {
    return axios.request({
      baseURL: this.baseUrl,
      url: data.url,
      method: data.method,
      data: data.body,
      headers: data.headers as Record<string, string>,
    })
  }
}
