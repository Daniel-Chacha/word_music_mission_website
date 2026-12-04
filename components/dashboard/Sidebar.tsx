'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { authClient } from '@/lib/auth-client'

export interface NavSection {
  label: string
  items: { href: string; label: string }[]
}

export function Sidebar({
  sections,
  user,
}: {
  sections: NavSection[]
  user: { name: string; email: string; roleLabel: string }
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      <div className="flex items-center justify-between border-b border-ink-600 px-5 py-3 lg:hidden">
        <Link href="/dashboard" className="text-sm font-extrabold uppercase tracking-[0.12em]">
          Dashboard
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="dashboard-nav"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-500"
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <aside
        id="dashboard-nav"
        className={`${open ? 'block' : 'hidden'} border-ink-600 lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r`}
      >
        <div className="flex h-full flex-col px-5 py-6">
          <Link href="/dashboard" className="hidden lg:block">
            <span className="block text-sm font-extrabold uppercase tracking-[0.12em]">Word Mission</span>
            <span className="eyebrow mt-1 block">Team dashboard</span>
          </Link>

          <nav aria-label="Dashboard" className="mt-2 flex-1 lg:mt-8">
            {sections.map((section) => (
              <div key={section.label} className="mt-6 first:mt-0">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-bone-dim">
                  {section.label}
                </p>
                <ul className="mt-2 space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={isActive(item.href) ? 'page' : undefined}
                        className={`block border-l-2 px-3 py-1.5 text-sm transition-colors ${
                          isActive(item.href)
                            ? 'border-gold-500 font-semibold text-bone'
                            : 'border-transparent text-bone-dim hover:text-gold-300'
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-8 border-t border-ink-600 pt-4 text-sm">
            <p className="truncate font-semibold">{user.name || user.email}</p>
            <p className="truncate text-xs text-bone-dim">
              {user.roleLabel} · {user.email}
            </p>
            <div className="mt-3 flex gap-4">
              <Link href="/" className="text-xs font-semibold uppercase tracking-[0.12em] text-bone-dim hover:text-gold-300">
                View site
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await authClient.signOut()
                  router.replace('/dashboard/login')
                  router.refresh()
                }}
                className="text-xs font-semibold uppercase tracking-[0.12em] text-bone-dim hover:text-gold-300"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
