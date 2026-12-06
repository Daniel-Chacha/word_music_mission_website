import pixels from '@/components/ui/pixels.module.css'

/** The sign-in pages: one card on the site's pixel-mosaic backdrop. */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className={`flex min-h-dvh items-center justify-center px-6 py-16 ${pixels.pixels}`}>
      <div className="surface-panel w-full max-w-md border border-ink-600 p-8">{children}</div>
    </main>
  )
}
