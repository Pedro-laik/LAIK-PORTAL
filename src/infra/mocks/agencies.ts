export interface IAgency {
  id: string
  name: string
  logo: string
  creci: string
  address: string
  city: string
  state: string
  neighborhood: string
  phone: string
  whatsapp: string
  email: string
  description: string
  propertyIds: string[]
}

export const MOCK_AGENCIES: IAgency[] = [
  {
    id: 'agency-1',
    name: 'Imobiliaria Horizonte',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=IH&backgroundColor=298ee6&textColor=ffffff&fontSize=40',
    creci: 'CRECI 12.345-J/SP',
    address: 'Av. Paulista, 1000 - Bela Vista',
    city: 'Sao Paulo',
    state: 'SP',
    neighborhood: 'Bela Vista',
    phone: '(11) 3456-7890',
    whatsapp: '551134567890',
    email: 'contato@horizonteimoveis.com.br',
    description: 'A Imobiliaria Horizonte atua no mercado imobiliario de Sao Paulo ha mais de 15 anos, oferecendo um servico personalizado e de excelencia para compra, venda e locacao de imoveis.',
    propertyIds: ['prop-1', 'prop-2', 'prop-5', 'prop-8'],
  },
  {
    id: 'agency-2',
    name: 'Imobiliaria Premium Imoveis',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=PI&backgroundColor=1a1a1a&textColor=ffffff&fontSize=40',
    creci: 'CRECI 23.456-J/SP',
    address: 'Rua Oscar Freire, 500 - Jardins',
    city: 'Sao Paulo',
    state: 'SP',
    neighborhood: 'Jardins',
    phone: '(11) 3789-0123',
    whatsapp: '551137890123',
    email: 'contato@premiumimoveis.com.br',
    description: 'Especializada em imoveis de alto padrao na regiao dos Jardins e Itaim Bibi. A Premium Imoveis oferece um portfolio exclusivo de apartamentos, coberturas e casas em condominios fechados.',
    propertyIds: ['prop-3', 'prop-6', 'prop-9', 'prop-10', 'prop-11'],
  },
  {
    id: 'agency-3',
    name: 'Viva Imoveis',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=VI&backgroundColor=29A366&textColor=ffffff&fontSize=40',
    creci: 'CRECI 34.567-J/SP',
    address: 'Rua Augusta, 1200 - Consolacao',
    city: 'Sao Paulo',
    state: 'SP',
    neighborhood: 'Consolacao',
    phone: '(11) 3012-3456',
    whatsapp: '551130123456',
    email: 'contato@vivaimoveis.com.br',
    description: 'A Viva Imoveis conecta voce ao imovel dos seus sonhos. Atendemos toda a regiao central de Sao Paulo com agilidade e transparencia.',
    propertyIds: ['prop-4', 'prop-7', 'prop-12'],
  },
  {
    id: 'agency-4',
    name: 'Elite Imobiliaria',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=EI&backgroundColor=D4A843&textColor=ffffff&fontSize=40',
    creci: 'CRECI 45.678-J/SP',
    address: 'Av. Faria Lima, 2000 - Pinheiros',
    city: 'Sao Paulo',
    state: 'SP',
    neighborhood: 'Pinheiros',
    phone: '(11) 3456-0987',
    whatsapp: '551134560987',
    email: 'contato@eliteimobiliaria.com.br',
    description: 'Referencia em imoveis corporativos e residenciais na regiao da Faria Lima e Vila Olimpia. A Elite Imobiliaria oferece consultoria completa para investidores e compradores.',
    propertyIds: ['prop-13', 'prop-14', 'prop-15', 'prop-16'],
  },
  {
    id: 'agency-5',
    name: 'Casa Nova Imoveis',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=CN&backgroundColor=E85D5D&textColor=ffffff&fontSize=40',
    creci: 'CRECI 56.789-J/SP',
    address: 'Rua Vergueiro, 3500 - Vila Mariana',
    city: 'Sao Paulo',
    state: 'SP',
    neighborhood: 'Vila Mariana',
    phone: '(11) 3098-7654',
    whatsapp: '551130987654',
    email: 'contato@casanovaimoveis.com.br',
    description: 'Atuamos na zona sul de Sao Paulo com foco em imoveis residenciais para familias. Atendimento humanizado e suporte completo do inicio ao fim.',
    propertyIds: ['prop-17', 'prop-18', 'prop-19'],
  },
]
