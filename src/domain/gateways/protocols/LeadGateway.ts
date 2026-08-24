import type { ILeadSubmitParams, ILeadSubmitResult } from '@/domain/models'

export interface LeadGateway {
  submitLead(params: ILeadSubmitParams): Promise<ILeadSubmitResult>
}
