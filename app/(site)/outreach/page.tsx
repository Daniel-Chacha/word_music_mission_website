import type { Metadata } from 'next'
import { getCollection } from '@/lib/data'
import { latest } from '@/lib/content'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { EventCard } from '@/components/content/EventCard'
import { Button } from '@/components/ui/Button'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export const metadata: Metadata = {
  title: 'Outreach',
  description: 'Upcoming school visits, mission reports, prayer requests and testimonies.',
}

export default async function OutreachPage() {
  const outreachItems = await getCollection('outreach')
  return (
    <Section>
      <Container className="intro">
        <p className="eyebrow">Outreach</p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.5rem,6vw,4.5rem)] font-black leading-[0.98] tracking-[-0.02em]">
          Where we are going, and what God has done
        </h1>

        <RevealGroup className="mt-14">
          {latest(outreachItems).map((item) => (
            <EventCard key={item.slug} item={item} />
          ))}
        </RevealGroup>

        <Reveal className="mt-14 flex flex-wrap gap-4">
          <Button href="/contact" variant="gold">
            Send a prayer request
          </Button>
          <Button href="/contact" variant="ghost">
            Invite us to your school
          </Button>
        </Reveal>
      </Container>
    </Section>
  )
}
