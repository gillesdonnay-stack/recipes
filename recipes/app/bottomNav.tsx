'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShoppingCart, BookOpen, Users } from 'lucide-react'

const NAV_ITEMS = [
  {
    href: '/shopping',
    label: 'Courses',
    icon: ShoppingCart,
  },
  {
    href: '/recipe',
    label: 'Recettes',
    icon: BookOpen,
  },
  {
    href: '/foyer',
    label: 'Foyer',
    icon: Users,
  },
]

export default function BottomNav() {
  const pathname = usePathname()

  // Masquer la barre sur l'écran de connexion
  if (pathname === '/login') {
    return null
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 pb-safe">
      <div className="max-w-md mx-auto flex justify-around items-center h-16">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          // Actif si l'URL correspond ou commence par le chemin (ex: /recettes/nouvelle)
          const isActive = pathname === href || pathname.startsWith(`${href}/`)

          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center w-full h-full gap-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'text-emerald-600'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
