import './globals.css'
import type { ReactNode } from 'react'
import NavBar from '../components/NavBar'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 dark:bg-black dark:text-white">
        <NavBar />
        {children}
      </body>
    </html>
  )
}

