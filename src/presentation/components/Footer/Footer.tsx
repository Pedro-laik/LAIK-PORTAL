'use client'

import {
  type TenantInstitutional,
  getTenantConfig,
} from '@/infra/config/tenant'
import Link from 'next/link'
import { Logo } from '../Logo/Logo'

interface FooterLink {
  label: string
  href: string
  /** Link externo (abre em nova aba). Detectado por http(s):// se omitido. */
  external?: boolean
}

type FooterIcon = 'instagram' | 'facebook'

interface FooterIconLink extends FooterLink {
  icon: FooterIcon
  ariaLabel: string
}

const InstagramIcon = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect
      x="3.75"
      y="3.75"
      width="16.5"
      height="16.5"
      rx="5"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="16.85" cy="7.15" r="1.15" fill="currentColor" />
  </svg>
)

const FacebookIcon = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M14.15 8.25H16V5.1c-.32-.04-1.42-.13-2.7-.13-2.66 0-4.49 1.67-4.49 4.75v2.83H5.9v3.52h2.91V24h3.57v-7.93h2.79l.44-3.52h-3.23V10.07c0-1.02.28-1.82 1.77-1.82Z"
      fill="currentColor"
    />
  </svg>
)

function getInstagramHandle(url: string): string {
  const handle = url.replace(/\/$/, '').split('/').filter(Boolean).pop()

  return handle ? `@${handle}` : 'Instagram'
}

function getNavigationColumns(
  tenant: string,
  brandName: string,
  institutional: TenantInstitutional,
): { title: string; links: FooterLink[] }[] {
  // As páginas institucionais são declaradas pelo tenant (institutional.*), não
  // deduzidas aqui. Um tenant white-label (laik) não tem aniversário de marca nem
  // loja física — antes ele herdava "Abyara 30 anos" e "Nossas lojas" no rodapé,
  // apontando pra páginas que falam de outra empresa.
  //
  // "Sobre nós" e "Nossas lojas" voltaram a apontar pro PORTAL em 07/08/2026: as
  // rotas /sobre e /lojas foram recriadas depois que o conteúdo real entrou.
  // Entre 06/08 e 07/08 elas apontaram pro site antigo, enquanto as páginas
  // estavam despublicadas por conter dado de template.
  const institutionalLinks: FooterLink[] = [
    { label: 'Sobre nós', href: '/sobre' },
    ...(institutional.anniversaryPage
      ? [{ label: `${brandName} 30 anos`, href: '/30-anos' }]
      : []),
    ...(institutional.storesPage
      ? [{ label: 'Nossas lojas', href: '/lojas' }]
      : []),
    { label: 'Termos de uso', href: '/termos' },
    { label: 'Privacidade', href: '/privacidade' },
  ]

  if (tenant === 'prontos') {
    return [
      {
        title: brandName,
        links: institutionalLinks,
      },
      {
        title: 'Serviços e Suporte',
        links: [
          { label: 'Imóveis prontos', href: '/busca' },
          { label: 'Anuncie seu imóvel', href: '/anunciar' },
          { label: 'Fale conosco', href: '/contato' },
        ],
      },
    ]
  }

  if (tenant === 'abyara') {
    return [
      {
        title: 'A Abyara',
        links: [
          { label: 'Sobre nós', href: '/sobre' },
          { label: 'Abyara 30 anos', href: '/30-anos' },
          // ⚠️ Estes dois apontavam pro site ANTIGO
          // (abyara.com.br/institucional/gente-e-gestao e /trabalhe-conosco).
          // Fazia sentido enquanto o site antigo existia; ele foi desligado e o
          // domínio passou a servir ESTE portal, então os links do nosso próprio
          // rodapé viraram 404 (achado em 18/08 — o Pedro caiu num deles).
          // Apontam pra página interna mais próxima até o conteúdo próprio existir.
          // TODO(conteúdo): recriar "Gente e gestão" e a LP de corretor no portal
          // (pedido de conteúdo de 06/08) e trocar estes destinos.
          { label: 'Gente e gestão', href: '/sobre' },
          { label: 'Seja um corretor associado', href: '/contato' },
          { label: 'Nossas lojas', href: '/lojas' },
          { label: 'Termos de uso', href: '/termos' },
          { label: 'Privacidade', href: '/privacidade' },
        ],
      },
      {
        title: 'Serviços e Suporte',
        links: [
          { label: 'Anuncie seu imóvel', href: '/anunciar' },
          { label: 'Lançamentos', href: '/busca?category=lancamentos' },
          // Aponta pro subdomínio NOVO, não pro abyaraprontos.com.br: aquele agora
          // é 301 pra cá (ver next.config), e mandar o usuário pelo salto é mais
          // lento e diluiria o SEO no domínio que estamos aposentando.
          { label: 'Exclusividades', href: 'https://prontos.abyara.com.br' },
          { label: 'Fale conosco', href: '/contato' },
        ],
      },
    ]
  }

  // Portal genérico (laik / kenlo): só as rotas que o produto realmente tem.
  return [
    {
      title: brandName,
      links: institutionalLinks,
    },
    {
      title: 'Serviços e Suporte',
      links: [
        { label: 'Buscar imóveis', href: '/busca' },
        { label: 'Anuncie seu imóvel', href: '/anunciar' },
        { label: 'Fale conosco', href: '/contato' },
      ],
    },
  ]
}

// Canais em destaque no rodapé: ícone + identificador curto.
const renderFooterIcon = (icon: FooterIcon) => {
  if (icon === 'instagram') {
    return <InstagramIcon className="h-5 w-5" />
  }

  return <FacebookIcon className="h-5 w-5" />
}

export const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { branding, tenant, institutional } = getTenantConfig()
  const instagramHandle = branding.social?.instagram
    ? getInstagramHandle(branding.social.instagram)
    : ''

  // Some se não houver nenhum canal cadastrado para o tenant.
  const iconLinks: FooterIconLink[] = [
    ...(branding.social?.instagram
      ? [
          {
            label: instagramHandle,
            ariaLabel: `Instagram ${instagramHandle}`,
            href: branding.social.instagram,
            icon: 'instagram' as const,
            external: true,
          },
        ]
      : []),
    ...(tenant === 'abyara'
      ? [
          {
            label: '@sejacorretorimobiliario',
            ariaLabel: 'Instagram Seja Corretor Imobiliário',
            href: 'https://www.instagram.com/sejacorretorimobiliario/',
            icon: 'instagram' as const,
            external: true,
          },
        ]
      : []),
    ...(branding.social?.facebook
      ? [
          {
            label: 'Facebook',
            ariaLabel: `Facebook ${branding.name}`,
            href: branding.social.facebook,
            icon: 'facebook' as const,
            external: true,
          },
        ]
      : []),
  ]

  const columns = [
    ...getNavigationColumns(tenant, branding.name, institutional),
    ...(iconLinks.length > 0
      ? [{ title: 'Redes Sociais', links: iconLinks }]
      : []),
  ]

  return (
    <footer className="bg-[#1a1a1a]">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo variant="light" size="md" />

            <p className="mt-6 max-w-sm font-manrope text-sm leading-relaxed text-[#808080]">
              {branding.tagline}
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="font-manrope text-sm font-semibold text-white">
                {column.title}
              </h3>

              <ul className="mt-4 space-y-3">
                {column.links.map((link) => {
                  const isExternal =
                    link.external ?? /^https?:\/\//.test(link.href)
                  const iconLink = link as FooterIconLink
                  const hasIcon = 'icon' in iconLink
                  const className = hasIcon
                    ? 'group inline-flex items-center gap-2 font-manrope text-sm text-[#b8c2cf] transition-colors hover:text-white'
                    : 'font-manrope text-sm text-[#808080] transition-colors hover:text-white'
                  const content = hasIcon ? (
                    <>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition-colors group-hover:border-white/25 group-hover:bg-white/10">
                        {renderFooterIcon(iconLink.icon)}
                      </span>
                      <span>{link.label}</span>
                    </>
                  ) : (
                    link.label
                  )

                  return (
                    <li key={link.label}>
                      {isExternal ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={hasIcon ? iconLink.ariaLabel : undefined}
                          className={className}
                        >
                          {content}
                        </a>
                      ) : (
                        <Link href={link.href} className={className}>
                          {content}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-white/10 pt-8 flex flex-col gap-2">
          {/* CRECI e endereço: exibir o CRECI é exigência do art. 4º da Lei
              6.530/78 pra quem anuncia intermediação imobiliária — e o site
              estava sem. Os dados saem do institucional da própria Abyara
              (rodapé de abyaraprontos.com.br, conferido em 06/08/2026).
              Falta CNPJ: não aparece em nenhum canal público deles, foi pedido
              ao Marketing. Quando chegar, entra nesta mesma linha. */}
          {branding.creci && (
            <p className="font-manrope text-sm text-[#b8c2cf]">
              CRECI {branding.creci}
              {branding.address && (
                <span className="text-[#808080]"> · {branding.address}</span>
              )}
            </p>
          )}
          <p className="font-manrope text-sm text-[#808080]">
            &copy; {currentYear} {branding.legalName}. Todos os direitos
            reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}
