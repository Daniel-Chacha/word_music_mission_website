import type { Metadata } from 'next'
import { getCollection, getEntry } from '@/lib/data'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { OUTREACH_CATEGORY_LABELS } from '@/content/outreach'
import { formatDate } from '@/lib/format'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ReadingProgress } from '@/components/motion/ReadingProgress'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export async function generateStaticParams() {
  const outreachItems = await getCollection('outreach')
  return outreachItems.map((item) => ({ slug: item.slug }))
}

export async function generateMetadata(
  props: PageProps<'/outreach/[slug]'>,
): Promise<Metadata> {
  const { slug } = await props.params
  const item = await getEntry('outreach', slug)
  if (!item) return {}
  return { title: item.title, description: item.excerpt }
}

export default async function OutreachItemPage(props: PageProps<'/outreach/[slug]'>) {
  const { slug } = await props.params
  const item = await getEntry('outreach', slug)
  if (!item) notFound()

  return (
    <>
      <ReadingProgress />
      <Section>
        <Container className="intro max-w-3xl">
          <div className="flex flex-wrap items-center gap-4">
            <Badge>{OUTREACH_CATEGORY_LABELS[item.category]}</Badge>
            <p className="text-sm text-bone-dim">{formatDate(item.date)}</p>
            {item.location && <p className="text-sm text-bone-dim">· {item.location}</p>}
          </div>

          <h1 className="mt-6 text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
            {item.title}
          </h1>

          {item.image && (
            <figure className="mt-10">
              <div className="surface-media relative overflow-hidden bg-ink-800">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  width={item.image.width}
                  height={item.image.height}
                  sizes="(min-width: 768px) 48rem, 100vw"
                  preload
                  className="h-auto w-full"
                />
              </div>
              {item.image.caption && (
                <figcaption className="mt-3 text-sm text-bone-dim">{item.image.caption}</figcaption>
              )}
            </figure>
          )}

          <RevealGroup className="mt-10 space-y-6">
            {item.body.map((paragraph, i) => (
              <p key={i} className="text-bone-dim">
                {paragraph}
              </p>
            ))}
          </RevealGroup>

          <Reveal className="mt-14">
            <Button href="/outreach" variant="ghost">
              All outreach
            </Button>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
