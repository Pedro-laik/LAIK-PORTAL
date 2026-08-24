import type { ILeadSubmitParams, ILeadSubmitResult } from '@/domain/models'

type Input = ILeadSubmitParams
type Output = ILeadSubmitResult

export type SubmitLeadUsecase = (input: Input) => Promise<Output>

type SubmitLeadGateway = {
  submitLead: (params: ILeadSubmitParams) => Promise<ILeadSubmitResult>
}

type Setup = (gateway: SubmitLeadGateway) => SubmitLeadUsecase

export const setupSubmitLeadUsecase: Setup =
  (gateway) =>
  async (input) => {
    // Validate required fields
    if (!input.name?.trim()) throw new Error('Nome é obrigatório')
    if (!input.phone?.trim()) throw new Error('Telefone é obrigatório')
    if (!input.propertyCode?.trim()) throw new Error('Código do imóvel é obrigatório')

    return gateway.submitLead({
      ...input,
      source: input.source || 'portal-kenlo',
    })
  }
