import { getTenantConfig } from '@/infra/config/tenant'
import { LegalPage } from '@/presentation/pages/legal/LegalPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Política de privacidade',
  description:
    'Saiba como o portal trata e protege os seus dados pessoais, conforme a LGPD.',
  alternates: {
    canonical: '/privacidade',
  },
}

// Conteúdo oficial — Aviso de Privacidade Abyara/Quantum (última atualização 07/05/2025).
//
// ⚠️ Este documento é da QUANTUM PARTNERS (grupo Abyara): nomeia o controlador,
// o DPO (dpo@abyara.com.br) e o site abyara.com.br. Ele vale para os tenants
// `abyara` e `prontos` — NÃO para um tenant de outra marca. Publicar isto sob
// outra marca declararia o controlador errado num documento de LGPD, que é
// justamente o tipo de erro que a lei pune. Ver ABYARA_SECTIONS vs. o caminho
// pendente lá embaixo.
const ABYARA_SECTIONS = [
  {
    heading: '1. Introdução',
    body: 'Este Aviso de Privacidade explica como a Abyara ("nós", "nosso" ou "a Empresa") coleta, utiliza, armazena e protege os dados pessoais dos usuários ("você" ou "titular dos dados") que acessam nosso website https://abyara.com.br/. Nosso compromisso é garantir a proteção da sua privacidade e cumprir a Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018).\n\nAo acessar e utilizar nosso website e seus serviços, você declara ter lido, compreendido e concordado com todos os termos deste Aviso de Privacidade. Esta concordância inclui a coleta e tratamento dos seus dados pessoais conforme as finalidades aqui descritas. Caso não concorde com qualquer disposição deste Aviso, solicitamos que interrompa imediatamente o uso de nossos serviços e entre em contato conosco pelos canais disponibilizados ao final deste documento.\n\nNota para Menores de 18 Anos: Este website não é destinado a crianças ou adolescentes menores de 18 anos. Não forneça dados pessoais se tiver menos de 18 anos. Representantes legais devem supervisionar crianças menores de 16 anos e assistir adolescentes entre 16 e 18 anos, quando aplicável.',
  },
  {
    heading: '2. Controlador dos Dados',
    body: 'O controlador dos dados pessoais coletados neste website é:\n\nNome da Empresa: Quantum Partners Intermediação Imobiliária LTDA\nContato: dpo@abyara.com.br',
  },
  {
    heading: '3. Dados Pessoais Coletados, Finalidades e Bases Legais',
    body: '3.1 Dados Pessoais Coletados\n\nDados Cadastrais: Nome completo; RG, CPF, CNH; E-mail; Data de nascimento; Gênero; Estado civil; Profissão; Escolaridade; Telefones para contato; Endereço; Informações financeiras.\n\nDados de Identificação Digital: Endereço IP e porta lógica; Dispositivo (versão do sistema operacional); Geolocalização; Registros de data e horário de cada ação que você realizar e telas acessadas; ID da sessão; Cookies.\n\n3.2 Finalidades e Bases Legais do Tratamento\n\n• Atender solicitações dos usuários (Dados Cadastrais) — Execução de contrato.\n• Identificar e autenticar você (Dados Cadastrais) — Execução de contrato.\n• Cumprir as obrigações decorrentes dos nossos serviços (Dados Cadastrais) — Execução de contrato.\n• Ampliar nosso relacionamento, informando sobre novidades, funcionalidades, conteúdos, notícias e eventos relevantes (Dados Cadastrais) — Consentimento.\n• Enriquecer sua experiência e promover produtos e serviços (Dados Cadastrais) — Consentimento.\n• Cumprir obrigações legais e regulatórias, incluindo a manutenção de registros exigida pelo Marco Civil da Internet e LGPD (Dados Cadastrais e de Identificação Digital) — Obrigação legal.\n• Aprimorar nossa Plataforma (Dados de Identificação Digital) — Legítimo interesse.\n• Realizar análises estatísticas de nossa Plataforma (Dados de Identificação Digital) — Legítimo interesse.\n• Conhecer melhor o perfil de nosso público (Dados Cadastrais e de Identificação Digital) — Legítimo interesse.\n• Prevenir fraudes e qualquer outro risco associado (Dados Cadastrais e de Identificação Digital) — Legítimo interesse.\n\n3.3 Responsabilidade pelos Dados e Consequências do Não Fornecimento\n\nVeracidade e Atualização: Você é o único responsável pela precisão, veracidade e atualização dos dados que fornece. É seu dever manter os dados atualizados para garantir a correta prestação de nossos serviços.\n\nLimitação de Acesso: Muitos de nossos serviços dependem diretamente dos dados informados acima, especialmente dados cadastrais. Caso opte por não fornecer certos dados, poderemos ficar impossibilitados de prestar total ou parcialmente nossos serviços a você.\n\nProcessamento de Dados: Reservamo-nos o direito de não processar ou tratar quaisquer dados se houver razões para crer que tal processamento possa implicar em infração a qualquer lei aplicável, ou se você estiver utilizando nossos serviços para fins ilegais, ilícitos ou contrários à moralidade.\n\n3.4 Decisões Automatizadas\n\nNão utilizamos nenhum tipo de processo decisório unicamente automatizado que possa afetar você significativamente ou produzir efeitos jurídicos sem intervenção humana apropriada.',
  },
  {
    heading: '4. Compartilhamento de Dados',
    body: '4.1 Hipóteses de Compartilhamento\n\n(i) Com autoridades competentes: para cumprir obrigações legais ou regulatórias, como solicitações de autoridades judiciais, fiscais ou administrativas, ou para atender ao Marco Civil da Internet e à LGPD.\n\n(ii) Prestadores de serviços terceirizados: com empresas que nos auxiliam na operação do website e na prestação de serviços (hospedagem, ferramentas de análise de dados e suporte técnico), sob cláusulas estritas de confidencialidade.\n\n(iii) Transações societárias: em casos de fusões, aquisições ou reestruturações societárias, os dados podem ser compartilhados com as partes envolvidas, para continuidade dos serviços ou para auditoria e due diligence.\n\n(iv) Pesquisas e publicidade: dados anonimizados podem ser compartilhados com parceiros para pesquisas de mercado, análises estatísticas ou campanhas publicitárias, sem risco à sua privacidade.\n\n4.2 Restrições de Compartilhamento\n\nNão compartilhamos seus dados pessoais com fabricantes de móveis, fornecedores de eletrodomésticos, consórcios ou entidades não relacionadas aos nossos serviços. Caso você receba contato de terceiros não identificados alegando ter obtido seus dados através de nós, entre em contato imediatamente pelos canais deste Aviso.\n\n4.3 Anonimização de Dados\n\nPara pesquisas de inteligência de mercado, divulgação de estatísticas à imprensa e campanhas publicitárias, os dados serão compartilhados apenas de forma anonimizada, de modo que não possibilite sua identificação direta ou indireta.\n\nTodos os compartilhamentos seguem os requisitos da LGPD, incluindo os princípios de finalidade, necessidade e segurança (Art. 6). Adotamos medidas técnicas e organizacionais, como criptografia e controles de acesso, para evitar acessos não autorizados, vazamentos ou uso indevido dos dados.',
  },
  {
    heading: '5. Transferência Internacional de Dados',
    body: '5.1 Armazenamento e Localização dos Dados\n\nOs dados pessoais coletados são armazenados prioritariamente em servidores localizados no Brasil. No entanto, podemos utilizar ambientes de recursos ou servidores em nuvem (cloud computing), o que poderá exigir a transferência e/ou processamento de seus dados para fora do Brasil.\n\n5.2 Garantias e Proteções\n\nQuando realizamos transferências internacionais de dados, garantimos a adoção de medidas adequadas de proteção, conforme o Art. 33 da LGPD, incluindo cláusulas contratuais específicas e outras salvaguardas técnicas e organizacionais.\n\n5.3 Transparência e Controle\n\nSempre que possível, informaremos antecipadamente sobre a necessidade de transferência internacional de dados. Você poderá solicitar informações sobre quais dados são transferidos, para quais países e quais proteções foram implementadas, pelos canais de atendimento indicados neste Aviso.',
  },
  {
    heading: '6. Direitos dos Titulares de Dados',
    body: '6.1 Seus Direitos Básicos\n\nVocê, como titular dos dados pessoais, tem os seguintes direitos garantidos pela LGPD (Art. 18):\n\n• Confirmação: verificar se tratamos seus dados.\n• Acesso: solicitar uma cópia dos dados.\n• Correção: atualizar dados inexatos.\n• Exclusão: solicitar exclusão, salvo obrigações legais.\n• Portabilidade: transferir dados a outro provedor.\n• Revogação de consentimento: retirar consentimento dado.\n• Oposição: opor-se a tratamentos específicos.\n• Informação sobre compartilhamento: saber com quem compartilhamos dados.\n• Revisão de decisões automatizadas: solicitar explicações sobre decisões automatizadas.\n\nPara exercer qualquer desses direitos, entre em contato com nosso Encarregado de Dados Pessoais/DPO pelo e-mail dpo@abyara.com.br. Analisaremos sua solicitação e responderemos no prazo legal de 15 (quinze) dias.\n\n6.2 Limitação de Acesso a Serviços\n\nSe você solicitar a exclusão de seus dados pessoais ou retirar o consentimento para finalidades fundamentais ao funcionamento de nossos serviços, estes poderão ficar indisponíveis para você. Antes de processar solicitações de exclusão, nosso DPO poderá informá-lo sobre as consequências específicas para seu acesso aos serviços.',
  },
  {
    heading: '7. Medidas de Segurança',
    body: '7.1 Nossas Medidas de Proteção\n\nImplementamos medidas técnicas e organizacionais apropriadas para proteger seus dados pessoais contra acesso não autorizado, perda acidental, destruição ou divulgação indevida, incluindo:\n\n• Criptografia: protocolos avançados para proteger dados sensíveis durante transmissão e armazenamento.\n• Firewalls e sistemas de detecção de intrusão: barreiras digitais para monitorar e controlar o tráfego de rede.\n• Controle de acesso: acesso interno restrito a profissionais autorizados, com base em proporcionalidade, necessidade e relevância.\n• Políticas e procedimentos: políticas de segurança da informação e treinamento regular da equipe.\n• Auditoria regular: avaliações periódicas dos sistemas e processos para identificar e corrigir vulnerabilidades.\n\n7.2 Sua Responsabilidade na Proteção de Dados\n\n• Proteja suas credenciais: mantenha o sigilo de suas senhas e dados de acesso.\n• Dispositivos compartilhados: sempre clique em "sair" ao encerrar a navegação em computadores compartilhados ou públicos.\n• Atualize seus dispositivos: mantenha navegador, antivírus e sistema operacional atualizados.\n• Verifique conexões seguras: ao fornecer informações sensíveis, certifique-se de que o site usa conexão segura (https://).\n\n7.3 Cuidado com Comunicações Suspeitas\n\nNunca solicitamos confirmação de dados por e-mails com anexos executáveis (.exe, .com, entre outros) ou links suspeitos. Se receber comunicações deste tipo supostamente em nosso nome, não clique em links nem baixe anexos e entre em contato conosco imediatamente pelos canais oficiais.\n\n7.4 Links para Sites Externos\n\nAo utilizar nosso website, você poderá ser conduzido, via link, a outros portais ou plataformas que podem coletar suas informações e ter suas próprias políticas de privacidade. Não somos responsáveis pelas políticas e pelo conteúdo de terceiros; recomendamos ler atentamente essas políticas antes de fornecer seus dados.',
  },
  {
    heading: '8. Cookies e Tecnologias Similares',
    body: 'Utilizamos cookies, pixel tags e armazenamento local:\n\n• Cookies essenciais: funcionamento do website.\n• Cookies de desempenho: análise de interação.\n• Cookies de funcionalidade: preferências do usuário.\n\nConsulte nossa Política de Cookies para detalhes. Você pode gerenciá-los nas configurações do navegador, sabendo que isso pode limitar funcionalidades.',
  },
  {
    heading: '9. Retenção de Dados',
    body: '9.1 Períodos de Retenção\n\n• Dados Cadastrais: 5 anos após a relação (Art. 27, Código de Defesa do Consumidor).\n• Dados de Identificação Digital: 6 meses (Art. 15, Marco Civil da Internet).\n• Outros: durante a relação ou até a revogação (Art. 9, II, LGPD).\n\n9.2 Extensão dos Prazos de Retenção\n\nPara fins de auditoria, segurança, controle de fraudes, proteção ao crédito e preservação de direitos, poderemos manter o histórico dos seus dados por prazo superior ao indicado nas seguintes situações: quando exigido por lei ou norma regulatória; para preservação de direitos em processos judiciais ou administrativos; para prevenir fraudes e garantir a segurança de nossos sistemas.\n\n9.3 Eliminação de Dados\n\nOs dados pessoais sob nosso controle serão eliminados quando: expirar a finalidade do tratamento; não forem mais necessários para cumprir obrigação legal; ou você solicitar o descarte (exceto quando a manutenção for autorizada por lei). Após o término dos períodos de retenção, comprometemo-nos a excluir ou anonimizar seus dados de forma segura.',
  },
  {
    heading: '10. Alterações neste Aviso',
    body: '10.1 Atualizações e Revisões: atualizações serão publicadas neste Aviso, com a data de revisão indicada ao final do documento.\n\n10.2 Notificações de Alterações Substanciais: em caso de alterações substanciais que exijam novo consentimento, notificaremos você pelos meios de contato fornecidos (e-mail, SMS ou notificações na plataforma). Consideramos substanciais as alterações que afetam seus direitos ou ampliam significativamente o tratamento de seus dados.\n\n10.3 Responsabilidade do Usuário: é sua responsabilidade verificar periodicamente este Aviso. O uso contínuo de nossos serviços após a publicação de alterações será considerado aceitação das mudanças.\n\n10.4 Competência para Alteração: a competência para alterar este Aviso é do Encarregado de Dados Pessoais (DPO).',
  },
  {
    heading: '11. Contato',
    body: 'Dúvidas? Contate:\n\nE-mail do DPO: dpo@abyara.com.br\nTelefone: (11) 5056-5454',
  },
  {
    heading: '12. Lei Aplicável e Jurisdição',
    body: '12.1 Legislação Aplicável: este Aviso é regido e interpretado de acordo com a legislação brasileira, no idioma português, especialmente a LGPD (Lei nº 13.709/2018), o Marco Civil da Internet (Lei nº 12.965/2014) e o Código de Defesa do Consumidor (Lei nº 8.078/1990).\n\n12.2 Resolução de Conflitos: em caso de litígio relacionado a este Aviso ou ao tratamento de dados pessoais, fica eleito o foro do domicílio do titular dos dados, salvo ressalva específica de competência pela legislação aplicável.',
  },
]

/**
 * Aviso PENDENTE — usado por tenant que ainda não tem documento próprio.
 *
 * Por que existe, em vez de reusar o texto da Abyara ou simplesmente dar 404:
 *  - reusar declararia o controlador e o DPO de outra empresa (erro de LGPD);
 *  - dar 404 esconderia que o site COLETA dado pessoal (login por OTP no
 *    WhatsApp, formulário de lead), e a LGPD exige informar o titular.
 * Então o honesto é publicar o que sabemos e dizer, na cara, o que falta.
 *
 * ⚠️ BLOQUEIO DE LANÇAMENTO: antes deste portal atender público em domínio
 * próprio, o jurídico precisa fornecer razão social do controlador, CNPJ, canal
 * do DPO e a base legal de cada tratamento. Sem isso, é ambiente de demonstração.
 */
const PENDENTE_SECTIONS = [
  {
    heading: '1. Situação deste documento',
    body: 'Este portal é um ambiente do produto Laik e ainda não possui Aviso de Privacidade definitivo publicado. O documento oficial, com a identificação do controlador dos dados, o canal do Encarregado (DPO) e a base legal de cada tratamento, está em elaboração pelo jurídico.\n\nEnquanto isso, esta página descreve de forma resumida e honesta quais dados o site coleta, para que você saiba o que acontece ao usar o portal. Se qualquer ponto abaixo não estiver claro o suficiente para a sua decisão, não informe dados pessoais e entre em contato pelos canais do site.',
  },
  {
    heading: '2. Quais dados o site coleta',
    body: 'Dados que você informa: nome e número de telefone (WhatsApp), quando você faz login no portal ou envia uma solicitação de contato/interesse em um imóvel.\n\nDados da conversa: as mensagens trocadas com a assistente de IA do portal, usadas para entender sua busca e sugerir imóveis.\n\nDados de navegação: páginas visitadas, filtros de busca aplicados e imóveis favoritados, usados para melhorar a recomendação e o funcionamento do site.',
  },
  {
    heading: '3. Para que usamos',
    body: 'Para autenticar seu acesso ao portal (envio de código de verificação por WhatsApp), responder sua solicitação, apresentar imóveis compatíveis com sua busca e, quando você demonstra intenção de negócio, encaminhar seu contato à equipe comercial responsável pelo atendimento.\n\nNão vendemos seus dados pessoais.',
  },
  {
    heading: '4. Seus direitos (LGPD)',
    body: 'A LGPD (Lei nº 13.709/2018, art. 18) garante a você, entre outros: confirmação de que tratamos seus dados, acesso a eles, correção de dados inexatos, exclusão, portabilidade, revogação do consentimento e informação sobre com quem compartilhamos.\n\nPara exercer qualquer desses direitos enquanto o canal do Encarregado não estiver publicado, use o "Fale conosco" do portal. A solicitação será encaminhada ao responsável pelo tratamento.',
  },
  {
    heading: '5. Lei aplicável',
    body: 'Este aviso é regido pela legislação brasileira, em especial a LGPD (Lei nº 13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014).',
  },
]

export default function PrivacidadePage() {
  const { tenant, branding } = getTenantConfig()

  // Só os tenants da Quantum/Abyara publicam o documento oficial dela.
  const ehAbyara = tenant === 'abyara' || tenant === 'prontos'

  if (ehAbyara) {
    return (
      <LegalPage
        eyebrow="Privacidade"
        title="Aviso de Privacidade"
        intro="Este Aviso de Privacidade descreve como a Abyara (Quantum Partners Intermediação Imobiliária LTDA) coleta, usa e protege os seus dados pessoais ao utilizar o nosso website, em conformidade com a LGPD."
        sections={ABYARA_SECTIONS}
        updatedAt="7 de maio de 2025"
        official
      />
    )
  }

  return (
    <LegalPage
      eyebrow="Privacidade"
      title="Aviso de Privacidade"
      intro={`Resumo de como o portal ${branding.name} trata os seus dados pessoais. O documento definitivo, com a identificação do controlador e o canal do Encarregado (DPO), está em elaboração.`}
      sections={PENDENTE_SECTIONS}
    />
  )
}
