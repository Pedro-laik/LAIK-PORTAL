export type HttpMethod = 'post' | 'get' | 'put' | 'delete'

export enum HttpStatusCode {
  unknown = -1,
  ok = 200,
  created = 201,
  noContent = 204,
  badRequest = 400,
  unauthorized = 401,
  forbidden = 403,
  notFound = 404,
  unprocessableEntity = 422,
  serverError = 500,
}

export type HttpRequest<Body = unknown> = {
  url: string
  method: HttpMethod
  body?: Body
  headers?: unknown
}

export type HttpResponse<Response = unknown> = {
  statusCode: HttpStatusCode
  error?: { message: string }
  data?: Response
  headers: unknown
}

export interface HttpError<Response = unknown> {
  status: HttpStatusCode
  message: string
  response?: HttpResponse<Response>
}

export interface HttpClient {
  request: <Body = unknown, Response = unknown>(
    data: HttpRequest<Body>,
  ) => Promise<HttpResponse<Response>>
}
