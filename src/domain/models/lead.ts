export interface ILead {
  id?: string
  name: string
  phone: string
  email?: string
  propertyCode: string
  message?: string
  source: string // e.g. 'portal-kenlo', 'whatsapp', 'agendamento'
  agencyId: string
  createdAt?: string
}

export interface ILeadSubmitParams {
  name: string
  phone: string
  email?: string
  propertyCode: string
  message?: string
  source?: string
}

export interface ILeadSubmitResult {
  success: boolean
  leadId?: string
  message?: string
}
