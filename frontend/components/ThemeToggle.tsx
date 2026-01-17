"use client"
import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    if (dark) root.classList.add('dark')
    else root.classList.remove('dark')
  }, [dark])
  return (
    <button
      className="px-3 py-1.5 text-sm rounded border dark:border-gray-700 dark:bg-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      onClick={() => setDark(d => !d)}
    >
      {dark ? '☀️ Light' : '🌙 Dark'} mode
    </button>
  )
}


