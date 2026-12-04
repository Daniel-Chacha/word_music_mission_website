import type { Metadata } from 'next'
import Image from 'next/image'
import { getImpactStats, getMinistry, getSite } from '@/lib/data'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { GoldRule } from '@/components/ui/GoldRule'
import { StatCounter } from '@/components/content/StatCounter'
import { TeamCard } from '@/components/content/TeamCard'
import { Button } from '@/components/ui/Button'
import pixels from '@/components/ui/pixels.module.css'
import seedling from '@/public/images/seedling.jpg'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export async function generateMetadata(): Promise<Metadata> {
  const ministry = await getMinistry()
  return { title: 'About', description: ministry.mission }
}

export default async function AboutPage() {
  const [site, ministry, stats] = await Promise.all([getSite(), getMinistry(), getImpactStats()])
  return (
    <>
      <Section className={pixels.pixels}>
        <Container className="intro">
          <p className="eyebrow">About Word Mission Team</p>
          <h1 className="mt-6 max-w-4xl text-[clamp(2.5rem,6vw,4.5rem)] font-black leading-[0.98] tracking-[-0.02em]">
            A team sent to the schools of this generation
          </h1>
          <p className="mt-8 max-w-2xl text-lg text-bone-dim">{site.missionStatement}</p>
        </Container>
      </Section>

      <GoldRule />

      <Section>
        <Container className="grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Our Vision" number="01" title="Where we are going" />
            <Reveal as="p" className="mt-8 text-bone-dim">
              {ministry.vision}
            </Reveal>
          </div>
          <div>
            <SectionHeading eyebrow="Our Mission" number="02" title="How we get there" />
            <Reveal as="p" className="mt-8 text-bone-dim">
              {ministry.mission}
            </Reveal>
          </div>
        </Container>
      </Section>

      <Section className="bg-ink-800">
        <Container>
          <SectionHeading eyebrow="What We Stand On" number="03" title="Our values" />
          <RevealGroup className="mt-14 grid gap-10 md:grid-cols-2">
            {ministry.values.map((value) => (
              <div key={value.title} className="border-t border-rule pt-6">
                <h3 className="text-xl font-bold">{value.title}</h3>
                <p className="mt-3 text-bone-dim">{value.description}</p>
              </div>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section className="on-photo grain relative overflow-hidden bg-scrim">
        {/* Full-bleed behind the text on small screens; on large screens the
            photo takes the right side so the seedling sits beside the story,
            fading in from the black ground on its left edge. */}
        <div className="absolute inset-0 lg:left-auto lg:w-[55%]">
          <Image
            src={seedling}
            alt=""
            fill
            sizes="(min-width: 1024px) 55vw, 100vw"
            placeholder="blur"
            className="object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-scrim via-scrim-mid to-scrim-mid lg:via-transparent lg:via-40% lg:to-transparent"
          />
        </div>
        <Container className="relative">
          <SectionHeading eyebrow="Our Story" number="04" title="How this began" />
          <RevealGroup className="mt-10 max-w-3xl space-y-6">
            {ministry.story.map((paragraph, i) => (
              <p key={i} className="text-bone-dim">
                {paragraph}
              </p>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section className="bg-ink-800">
        <Container>
          <SectionHeading
            eyebrow="Our Impact"
            number="05"
            title="The numbers behind the mission"
          />
          <RevealGroup className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <StatCounter key={stat.label} stat={stat} />
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading eyebrow="The Team" number="06" title="Who we are" />
          <RevealGroup className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {ministry.team.map((member) => (
              <TeamCard key={member.name} member={member} />
            ))}
          </RevealGroup>
          <Reveal className="mt-14">
            <Button href="/contact" variant="gold">
              Invite us to your school
            </Button>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
