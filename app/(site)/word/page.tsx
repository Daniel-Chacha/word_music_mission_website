import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getCollection } from '@/lib/data'
import { latest, todaysDevotional, currentMemoryVerse } from '@/lib/content'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Button } from '@/components/ui/Button'
import { ScriptureBlock } from '@/components/content/ScriptureBlock'
import { DevotionalCard } from '@/components/content/DevotionalCard'
import pixels from '@/components/ui/pixels.module.css'
import openBible from '@/public/images/open-bible.jpg'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export const metadata: Metadata = {
  title: 'The Word',
  description:
    'Daily devotions, Bible studies, sermons, memory verses and downloadable teaching notes.',
}

export default async function WordPage() {
  const [devotionals, bibleStudies, sermons, teachingNotes, memoryVerses] = await Promise.all([
    getCollection('devotionals'),
    getCollection('bibleStudies'),
    getCollection('sermons'),
    getCollection('teachingNotes'),
    getCollection('memoryVerses'),
  ])
  const today = todaysDevotional(devotionals)
  const verse = currentMemoryVerse(memoryVerses)

  return (
    <>
      <Section className="on-photo grain relative overflow-hidden bg-ink-800">
        <Image
          src={openBible}
          alt=""
          fill
          preload
          sizes="100vw"
          placeholder="blur"
          className="object-cover"
        />
        {/* Darker on the left, where the text sits, so the photo stays visible
            on the right without costing legibility. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-scrim via-scrim-mid via-70% to-scrim-mid lg:to-transparent"
        />
        <Container className="intro relative">
          <p className="eyebrow">The Word of God</p>
          <h1 className="mt-6 max-w-4xl text-[clamp(2.5rem,6vw,4.5rem)] font-black leading-[0.98] tracking-[-0.02em]">
            Feed on the Word
          </h1>
          <p className="mt-8 max-w-2xl text-lg text-bone-dim">
            A daily devotion, studies to go deeper, sermons to listen to, and notes you
            can carry into your own group.
          </p>
        </Container>
      </Section>

      {today && (
        <Section className="bg-ink-800">
          <Container className="grid gap-14 lg:grid-cols-[1fr_1.2fr]">
            <SectionHeading eyebrow="Today" number="01" title="Today's devotion" />
            <Reveal>
              <ScriptureBlock reference={today.verseRef} text={today.verseText} />
              <h3 className="mt-10 text-2xl font-bold">{today.title}</h3>
              <p className="mt-4 text-bone-dim">{today.body[0]}</p>
              <Button href={`/word/devotionals/${today.slug}`} variant="gold" className="mt-8">
                Read it
              </Button>
            </Reveal>
          </Container>
        </Section>
      )}

      {verse && (
        <Section className={`border-y border-black/10 ${pixels.pixels}`}>
          <Container>
            <SectionHeading eyebrow="Memory Verse" number="02" title="Hide it in your heart" />
            <ScriptureBlock
              reference={verse.reference}
              text={verse.text}
              className="mt-10 max-w-3xl"
            />
          </Container>
        </Section>
      )}

      <Section className="bg-ink-800">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Devotionals" number="03" title="Recent devotions" />
            <Button href="/word/devotionals" variant="ghost">
              All devotions
            </Button>
          </div>
          <RevealGroup className="mt-14 grid gap-8 md:grid-cols-3">
            {latest(devotionals, 3).map((devotional) => (
              <DevotionalCard key={devotional.slug} devotional={devotional} />
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section>
        <Container>
          <RevealGroup className="grid gap-14 md:grid-cols-3">
            <HubLink
              href="/word/bible-studies"
              eyebrow="04"
              title="Bible Studies"
              description={`${bibleStudies.length} studies for going deeper, alone or in a group.`}
            />
            <HubLink
              href="/word/sermons"
              eyebrow="05"
              title="Sermons"
              description={`${sermons.length} messages preached on mission and at camp.`}
            />
            <HubLink
              href="/word/notes"
              eyebrow="06"
              title="Teaching Notes"
              description={`${teachingNotes.length} downloadable guides for leaders.`}
            />
          </RevealGroup>
        </Container>
      </Section>
    </>
  )
}

function HubLink({
  href,
  eyebrow,
  title,
  description,
}: {
  href: string
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <Link
      href={href}
      className="group block border-t border-rule pt-6 transition-colors hover:border-gold-500"
    >
      <p className="eyebrow">{eyebrow}</p>
      <h3 className="mt-3 text-2xl font-bold transition-colors group-hover:text-gold-300">
        {title}
      </h3>
      <p className="mt-3 text-sm text-bone-dim">{description}</p>
    </Link>
  )
}
