import type { ReactNode } from 'react'
import Sidebar from './Sidebar'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-void text-mist flex flex-col md:flex-row">
      <Sidebar />
      <div className="flex-1 pl-0 md:pl-16 pb-20 md:pb-0 transition-all duration-300">
        <main className="p-4 sm:p-6 md:p-8 max-w-5xl mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
