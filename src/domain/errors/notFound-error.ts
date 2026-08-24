import { HttpError, HttpStatusCode } from '../gateways'

export class NotFoundError extends Error implements HttpError {
  status: HttpStatusCode

  constructor(message?: string) {
    super(message)
    this.name = 'NotFound'
    this.status = HttpStatusCode.notFound
  }
}
