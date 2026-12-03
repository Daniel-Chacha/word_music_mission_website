import Image from 'next/image'
import Link from 'next/link'
import { site } from '@/content/site'
import { Container } from './Container'
import { MobileMenu } from './MobileMenu'
import { Button } from '@/components/ui/Button'
import { CartLink } from '@/components/commerce/CartLink'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import logo from '@/public/images/wm_logo.jpeg'

export function Header() {
  return (
    <header className="on-brand surface-header sticky top-0 z-40">
      <Container className="flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-3 leading-none">
          <Image
            src={logo}
            alt=""
            loading="eager"
            sizes="80px"
            className="h-11 w-auto rounded-sm"
          />
          <span className="flex flex-col max-sm:sr-only">
            <span className="text-lg font-extrabold uppercase tracking-[0.08em] text-bone">
              Word Mission
            </span>
            <span className="eyebrow mt-1">Team · TV</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm font-medium text-bone-dim transition-colors hover:text-gold-300"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <CartLink />
          {/* Phones get Support from the menu instead. `max-sm:hidden`, not
              `hidden sm:inline-flex`: Button's own `inline-flex` would win. */}
          <Button href="/support" variant="give" className="max-sm:hidden">
            Support Us
          </Button>
          <MobileMenu />
        </div>
      </Container>
    </header>
  )
}
