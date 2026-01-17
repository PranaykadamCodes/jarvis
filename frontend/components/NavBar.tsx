"use client"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from './ThemeToggle'
import { Bot, Settings, Mic, MessageSquare } from 'lucide-react'

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/chat', label: 'Chat' },
  { href: '/settings', label: 'Settings' },
  { href: '/voice', label: 'Voice' },
]

export default function NavBar() {
  const pathname = usePathname()
  return (
    <nav className="w-full border-b bg-white dark:bg-black dark:text-white dark:border-gray-800">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="font-semibold flex items-center gap-2"><Bot size={18}/> Jarviss</div>
        <ul className="flex items-center gap-4 text-sm">
          {links.map((l) => {
            const active = pathname === l.href
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`px-2 py-1 rounded ${active ? 'bg-black text-white dark:bg-white dark:text-black' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-900'}`}
                >
                  {l.label === 'Settings' ? <span className="inline-flex items-center gap-1"><Settings size={14}/> {l.label}</span> : l.label === 'Voice' ? <span className="inline-flex items-center gap-1"><Mic size={14}/> {l.label}</span> : l.label === 'Chat' ? <span className="inline-flex items-center gap-1"><MessageSquare size={14}/> {l.label}</span> : l.label}
                </Link>
              </li>
            )
          })}
        </ul>
        <ThemeToggle />
      </div>
    </nav>
  )
}


