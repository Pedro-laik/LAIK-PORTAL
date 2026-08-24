import { HttpError, HttpStatusCode } from '../gateways'

export class ForbiddenError extends Error implements HttpError {
  status: HttpStatusCode

  constructor() {
    super('Permissão insuficiente para acessar este recurso')
    this.name = 'ForbiddenError'
    this.status = HttpStatusCode.forbidden
  }
}
