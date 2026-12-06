import type { Metadata } from 'next'
import { getSite } from '@/lib/data'
import { whatsappLink } from '@/lib/whatsapp'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { Button } from '@/components/ui/Button'
import { SendOnWhatsApp } from './SendOnWhatsApp'

export const metadata: Metadata = {
  title: 'Send Your Order',
  robots: { index: false, follow: false },
}

export default async function OrderReceivedPage(props: PageProps<'/merch/order-received'>) {
  const { ref } = await props.searchParams
  const reference = typeof ref === 'string' && /^WMT-[0-9A-Z]+-[0-9A-Z]+$/.test(ref) ? ref : null
  const site = await getSite()
  const chatUrl = whatsappLink(
    site.contact.whatsapp,
    reference ? `Hello! I placed order ${reference} on the website.` : 'Hello! I have a question about the shop.',
  )

  return (
    <Section>
      <Container className="intro max-w-2xl">
        <p className="eyebrow">One last step</p>
        <h1 className="mt-6 text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
          Send your order on WhatsApp
        </h1>

        <p className="mt-6 text-bone-dim">
          Your order is ready. Tap the button to open WhatsApp with it already written out, then press
          send. We will reply there with the delivery cost and how to pay.
        </p>

        {reference && (
          <div className="surface-panel mt-12 flex justify-between border border-rule p-8">
            <span className="eyebrow">Order reference</span>
            <span className="font-mono text-gold-300">{reference}</span>
          </div>
        )}

        <div className="mt-10">
          {reference ? (
            <SendOnWhatsApp reference={reference} fallbackUrl={chatUrl} />
          ) : (
            <Button href={chatUrl} variant="gold">
              Message us on WhatsApp
            </Button>
          )}
        </div>

        <p className="mt-6 text-sm text-bone-dim">
          WhatsApp did not open? Message us on {site.contact.whatsapp}
          {reference && ' and include your order reference'}.
        </p>

        <Button href="/merch" variant="ghost" className="mt-10">
          Keep shopping
        </Button>
      </Container>
    </Section>
  )
}
