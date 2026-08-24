import type { Converter } from '@/domain/gateways'
import type { IProperty, PropertyType, PropertyPurpose } from '@/domain/models'
import type { IKenloProperty } from '@/domain/models/kenlo-property'

/**
 * Converte um imóvel da API Kenlo Open API para o modelo interno IProperty.
 * Centraliza toda a lógica de mapeamento entre as duas estruturas.
 */
export class KenloPropertyConverter implements Converter<IKenloProperty, IProperty> {
  convert(input: IKenloProperty): IProperty {
    const details = input.details
    const pricing = details?.pricing
    const location = details?.location
    const fullLocation = location?.fullLocation

    return {
      id: input.id,
      code: input.propertyCode || '',
      title: input.title || this.buildTitle(input),
      location: this.buildLocationString(location),
      address: fullLocation?.address
        ? `${fullLocation.address}${fullLocation.streetNumber ? `, ${fullLocation.streetNumber}` : ''}`
        : '',
      neighborhood: location?.neighborhood || '',
      city: location?.city || '',
      state: location?.state?.abbreviation || 'SP',
      image: this.getPrimaryImage(input.media?.image),
      images: this.getAllImages(input.media?.image),
      area: details?.area?.valueUsable || details?.area?.valueTotal || 0,
      bedrooms: details?.bedrooms || 0,
      bathrooms: details?.bathrooms || 0,
      parking: details?.garage?.value || 0,
      salePrice: this.formatPrice(pricing?.salePrice?.value),
      rentPrice: this.formatPrice(pricing?.rentPrice?.value),
      badges: this.buildBadges(input),
      type: this.mapPropertyType(details?.propertyType),
      purpose: this.mapPurpose(input.purpose),
      description: details?.description || '',
      suites: details?.suites,
      floor: details?.floors,
      condominiumFee: this.formatPrice(pricing?.condoPrice?.value),
      iptu: this.buildIptuString(pricing),
      amenities: details?.features || [],
      agentId: this.buildAgentId(input.brokersCaptured),
      createdAt: details?.createAt || new Date().toISOString(),
      latitude: fullLocation?.latitude ? parseFloat(fullLocation.latitude) : undefined,
      longitude: fullLocation?.longitude ? parseFloat(fullLocation.longitude) : undefined,
      // Campos extras da Kenlo que guardamos para referência
      kenloId: input.id,
      registrationNumber: input.registrationNumber,
      brokerName: input.brokersCaptured?.name,
      brokerPhone: input.brokersCaptured?.phone,
      brokerEmail: input.brokersCaptured?.email,
      updatedAt: details?.updateAt,
    }
  }

  private buildTitle(input: IKenloProperty): string {
    const type = input.details?.propertyType || 'Imóvel'
    const neighborhood = input.details?.location?.neighborhood || ''
    const city = input.details?.location?.city || ''
    const parts = [type, neighborhood, city].filter(Boolean)
    return parts.join(' em ')
  }

  private buildLocationString(location?: IKenloProperty['details']['location']): string {
    if (!location) return ''
    const parts = [location.neighborhood, location.city, location.state?.abbreviation].filter(
      Boolean
    )
    return parts.join(', ')
  }

  private getPrimaryImage(images?: { caption: string; isPrimary: boolean; url: string }[]): string {
    if (!images || images.length === 0) return ''
    const primary = images.find((img) => img.isPrimary)
    return primary?.url || images[0]?.url || ''
  }

  private getAllImages(images?: { caption: string; isPrimary: boolean; url: string }[]): string[] {
    if (!images) return []
    // Coloca a imagem primária primeiro
    const sorted = [...images].sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1
      if (!a.isPrimary && b.isPrimary) return 1
      return 0
    })
    return sorted.map((img) => img.url).filter(Boolean)
  }

  private formatPrice(value?: number): string {
    if (!value || value === 0) return ''
    return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  }

  private buildBadges(input: IKenloProperty): string[] {
    const badges: string[] = []
    const highlight = input.details?.highlightLevel
    if (highlight === 'exclusive' || highlight === 'Exclusivo') {
      badges.push('Exclusivo')
    }
    if (highlight === 'featured' || highlight === 'Destaque') {
      badges.push('Destaque')
    }
    if (input.details?.suites && input.details.suites > 0) {
      badges.push(`${input.details.suites} suíte${input.details.suites > 1 ? 's' : ''}`)
    }
    return badges
  }

  private mapPropertyType(kenloType?: string): PropertyType {
    if (!kenloType) return 'apartamento'
    const normalized = kenloType.toLowerCase().trim()

    const typeMap: Record<string, PropertyType> = {
      casa: 'casa',
      sobrado: 'casa',
      apartamento: 'apartamento',
      flat: 'apartamento',
      studio: 'apartamento',
      kitnet: 'apartamento',
      cobertura: 'cobertura',
      penthouse: 'cobertura',
      terreno: 'terreno',
      lote: 'terreno',
      comercial: 'comercial',
      sala: 'comercial',
      loja: 'comercial',
      galpão: 'comercial',
      galpao: 'comercial',
      rural: 'rural',
      chácara: 'rural',
      chacara: 'rural',
      fazenda: 'rural',
      sítio: 'rural',
      sitio: 'rural',
    }

    return typeMap[normalized] || 'apartamento'
  }

  private mapPurpose(kenlopurpose?: string): PropertyPurpose[] {
    if (!kenlopurpose) return ['comprar']
    const normalized = kenlopurpose.toLowerCase().trim()

    if (normalized.includes('venda') || normalized.includes('sale')) {
      if (normalized.includes('aluguel') || normalized.includes('rent')) {
        return ['comprar', 'alugar']
      }
      return ['comprar']
    }
    if (normalized.includes('aluguel') || normalized.includes('rent')) {
      return ['alugar']
    }
    if (normalized.includes('temporada') || normalized.includes('season')) {
      return ['temporada']
    }
    return ['comprar']
  }

  private buildIptuString(pricing?: IKenloProperty['details']['pricing']): string {
    if (!pricing?.iptuList || pricing.iptuList.length === 0) return ''
    const firstIptu = pricing.iptuList[0]
    if (!firstIptu?.installmentAmount?.value) return ''
    return this.formatPrice(firstIptu.installmentAmount.value)
  }

  private buildAgentId(broker?: IKenloProperty['brokersCaptured']): string {
    if (!broker?.name) return ''
    // Gera um ID determinístico a partir do email do corretor
    return broker.email || broker.name.toLowerCase().replace(/\s+/g, '-')
  }
}
