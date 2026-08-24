import { HttpError, HttpStatusCode } from '../gateways'

export class UnauthorizedError extends Error implements HttpError {
  status: HttpStatusCode

  constructor() {
    super('Não autorizado')
    this.name = 'UnauthorizedError'
    this.status = HttpStatusCode.unauthorized
  }
}
