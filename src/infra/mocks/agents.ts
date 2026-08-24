import type { IAgent } from '@/domain/models'

export const MOCK_AGENTS: IAgent[] = [
  {
    id: 'agent-1',
    name: 'Ricardo Mendes',
    photo: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Ricardo',
    phone: '(11) 99876-5432',
    whatsapp: '5511998765432',
    email: 'ricardo.mendes@mobimoveis.com.br',
    creci: 'CRECI 123.456-F/SP',
  },
  {
    id: 'agent-2',
    name: 'Fernanda Oliveira',
    photo: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Fernanda',
    phone: '(11) 98765-4321',
    whatsapp: '5511987654321',
    email: 'fernanda.oliveira@mobimoveis.com.br',
    creci: 'CRECI 234.567-F/SP',
  },
  {
    id: 'agent-3',
    name: 'Carlos Eduardo Silva',
    photo: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Carlos',
    phone: '(11) 97654-3210',
    whatsapp: '5511976543210',
    email: 'carlos.silva@mobimoveis.com.br',
    creci: 'CRECI 345.678-F/SP',
  },
  {
    id: 'agent-4',
    name: 'Ana Beatriz Costa',
    photo: 'https://api.dicebear.com/9.x/adventurer/svg?seed=AnaBeatriz',
    phone: '(11) 96543-2109',
    whatsapp: '5511965432109',
    email: 'ana.costa@mobimoveis.com.br',
    creci: 'CRECI 456.789-F/SP',
  },
]
