import type { IProperty } from '@/domain/models'

const TYPE_LABELS: Record<string, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  cobertura: 'Cobertura',
  terreno: 'Terreno',
  comercial: 'Comercial',
  rural: 'Rural',
}

export function formatPropertyTitle(property: Pick<IProperty, 'type' | 'area' | 'purpose' | 'title'>, tenant: string): string {
  if (tenant !== 'prontos') {
    return property.title
  }

  const typeLabel = TYPE_LABELS[property.type] || 'Imóvel'
  const areaPart = property.area > 0 ? `, ${property.area}m²` : ''
  
  let operationPart = ''
  if (property.purpose.includes('comprar') && property.purpose.includes('alugar')) {
    operationPart = ' à venda / para alugar'
  } else if (property.purpose.includes('comprar')) {
    operationPart = ' à venda'
  } else if (property.purpose.includes('alugar')) {
    operationPart = ' para alugar'
  } else if (property.purpose.includes('temporada')) {
    operationPart = ' para temporada'
  }

  return `${typeLabel}${areaPart}${operationPart}`
}
