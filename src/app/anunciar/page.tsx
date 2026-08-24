import { AdvertisePage } from '@/presentation/pages/advertise/AdvertisePage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Vender ou Alugar seu Imovel | Abyara',
  description:
    'Encontre imobiliarias parceiras Abyara na sua regiao para anunciar a venda ou locacao do seu imovel.',
}

export default function AnunciarPage() {
  return <AdvertisePage />
}
