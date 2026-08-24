import { getTenantConfig } from '@/infra/config/tenant'

export const Navbar = () => {
  const { branding } = getTenantConfig()
  return (
    <header className="absolute top-0 left-0 right-0 z-50 bg-transparent">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col leading-none">
            <span className="text-white font-black text-2xl tracking-tight">{branding.name}</span>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-6">
          <button
            type="button"
            className="flex items-center gap-2 text-white text-sm font-medium hover:opacity-80 transition-opacity"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Descobrir
          </button>

          <button
            type="button"
            className="flex items-center gap-2 text-white text-sm font-medium hover:opacity-80 transition-opacity"
          >
            <div className="relative">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span className="absolute -top-2 -right-2 bg-blue-500 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                2
              </span>
            </div>
            Minhas visitas
          </button>

          {/* Avatar */}
          <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white cursor-pointer">
            <img
              src="https://i.pravatar.cc/40?img=47"
              alt="Usuário"
              className="w-full h-full object-cover"
            />
          </div>
        </nav>
      </div>
    </header>
  )
}
