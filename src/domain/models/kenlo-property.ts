// Exact mapping of Kenlo Open API /v1/properties response
export interface IKenloPropertyResponse {
  provider: IKenloProvider
  properties: IKenloProperty[]
}

export interface IKenloProvider {
  correlationAudit: string
  agencyID: number
  creci: string
  website: string
  agencyBranch: string
  requestDate: string
  name: string
  email: string
  telephone: string
}

export interface IKenloProperty {
  id: string
  propertyCode: string
  registrationNumber: string
  title: string
  purpose: string
  media: IKenloMedia
  details: IKenloPropertyDetails
  brokersCaptured: IKenloBroker
  owner: IKenloOwner[]
}

export interface IKenloMedia {
  image: { caption: string; isPrimary: boolean; url: string }[]
  video: { name: string; url: string }[]
  imageCondo: { caption: string; url: string }[]
}

export interface IKenloPropertyDetails {
  usageType: string
  propertyType: string
  description: string
  bedrooms: number
  bathrooms: number
  floors: number
  buildings: number
  suites: number
  highlightLevel: string
  pretension: IKenloPricingValue
  area: {
    unit: string
    valueTotal: number
    valueUsable: number
  }
  garage: {
    type: string
    value: number
  }
  pricing: IKenloPricing
  features: string[]
  location: IKenloLocation
  createAt: string
  updateAt: string
}

export interface IKenloPricingValue {
  value: number
  currency: string
}

export interface IKenloPricing {
  rentPrice: IKenloPricingValue
  salePrice: IKenloPricingValue
  condoPrice: IKenloPricingValue
  iptuNotPaid: boolean
  iptuList: {
    installmentAmount: IKenloPricingValue
    installmentQuantity: number
  }[]
}

export interface IKenloLocation {
  type: string
  country: { abbreviation: string; value: string }
  state: { abbreviation: string; value: string }
  city: string
  zone: string
  neighborhood: string
  fullLocation: {
    address: string
    streetNumber: string
    complement: string
    postalCode: string
    latitude: string
    longitude: string
  }
}

export interface IKenloBroker {
  name: string
  email: string
  phone: string
}

export interface IKenloOwner {
  identification: string
  name: string
  email: string
  phone: string
}
