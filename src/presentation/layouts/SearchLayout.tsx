import { Navbar } from '../components/Navbar'

interface SearchLayoutProps {
  children: React.ReactNode
}

export const SearchLayout = ({ children }: SearchLayoutProps) => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 pt-[72px]">
        {children}
      </main>
    </div>
  )
}
