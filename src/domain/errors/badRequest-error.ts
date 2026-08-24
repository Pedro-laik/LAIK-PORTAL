import { HttpError, HttpStatusCode } from '../gateways'

export class BadRequestError extends Error implements HttpError {
  status: HttpStatusCode

  constructor(message?: string) {
    super(message)
    this.name = 'BadRequestError'
    this.status = HttpStatusCode.badRequest
  }
}
