import Image from 'next/image'
import { getCollection, getFieldPhotos, getHome, getImpactStats, getMinistry, getSite } from '@/lib/data'
import { latest, todaysDevotional, currentMemoryVerse } from '@/lib/content'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { Button } from '@/components/ui/Button'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { HeroCarousel } from '@/components/media/HeroCarousel'
import { ScriptureBlock } from '@/components/content/ScriptureBlock'
import { StatCounter } from '@/components/content/StatCounter'
import { VideoCard } from '@/components/content/VideoCard'
import { EventCard } from '@/components/content/EventCard'
import { PostCard } from '@/components/content/PostCard'
import { ProductCard } from '@/components/commerce/ProductCard'
import { FieldPhotos } from '@/components/content/FieldPhotos'
import pixels from '@/components/ui/pixels.module.css'
import teamInSchool from '@/public/images/IMG_20260920_084503_143.jpg'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export default async function HomePage() {
  const [site, ministry, stats, home, videos, devotionals, memoryVerses, fieldPhotos, outreach, posts, products] = await Promise.all([
    getSite(),
    getMinistry(),
    getImpactStats(),
    getHome(),
    getCollection('videos'),
    getCollection('devotionals'),
    getCollection('memoryVerses'),
    getFieldPhotos(),
    getCollection('outreach'),
    getCollection('posts'),
    getCollection('products'),
  ])
  const featured = latest(videos, 3)
  const devotional = todaysDevotional(devotionals)
  const verse = currentMemoryVerse(memoryVerses)
  const recentOutreach = latest(outreach, 3)
  const recentPosts = latest(posts, 3)
  // Featured products first, then the rest in catalogue order.
  const shopPicks = [...products].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 4)

  // Sections with nothing to show are left out; the rest keep counting up and
  // alternating backgrounds after the first two (01 Impact, 02 Who we are).
  const shown = [
    recentOutreach.length > 0 && 'outreach',
    'gallery',
    devotional && 'word',
    recentPosts.length > 0 && 'blog',
    shopPicks.length > 0 && 'shop',
  ].filter(Boolean) as string[]
  const place = (key: string) => {
    const n = shown.indexOf(key) + 3
    return {
      number: String(n).padStart(2, '0'),
      className: n % 2 ? 'bg-azure' : `bg-ink-800 border-y border-black/10 ${pixels.pixels}`,
    }
  }

  return (
    <>
      <HeroCarousel slides={home.heroSlides} label="Photos from the mission">
        <p className="eyebrow">Word Mission Team  </p>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,5.5rem)] sm:mt-6 font-black leading-[0.92] tracking-[-0.03em]">
          Reaching the next generation
        </h1>
        <p className="mt-5 max-w-2xl text-base text-bone-dim sm:mt-8 sm:text-lg max-sm:[@media(max-height:740px)]:hidden">{site.missionStatement}</p>
        <div className="mt-6 flex flex-wrap gap-3 sm:mt-10 sm:gap-4">
          <Button href="/gallery" variant="gold" size="lg" className="max-sm:px-4 max-sm:py-2.5 max-sm:text-sm">
            Watch Videos
          </Button>
          {/* <Button href="/support" variant="give" size="lg" className="max-sm:px-4 max-sm:py-2.5 max-sm:text-sm">
            Support the Mission
          </Button> */}
          <Button href="/word" variant="ghost" size="lg" className="max-sm:px-4 max-sm:py-2.5 max-sm:text-sm">
            Read the Word
          </Button>
        </div>
      </HeroCarousel>

      <Section className="bg-azure">
        <Container>
          <SectionHeading
            eyebrow="Our Impact"
            number="01"
            title="What God is doing through this team"
            description="Four years of school missions. Every figure below represents students we have stood in front of, prayed with, and continue to walk alongside."
          />
          <RevealGroup className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((stat) => (
              <StatCounter key={stat.label} stat={stat} />
            ))}
          </RevealGroup>
          {fieldPhotos.length > 0 && (
            <div className="mt-20">
              <h3 className="text-xl font-bold">From recent visits</h3>
              <div className="mt-8">
                <FieldPhotos photos={fieldPhotos} />
              </div>
            </div>
          )}
        </Container>
      </Section>

      <Section className={`bg-ink-800 border-y border-black/10 ${pixels.pixels}`}>
        <Container className="grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Who We Are"
              number="02"
              title="We go where the students are"
            />
            <Reveal className="mt-8">
              <p className="text-bone-dim">{ministry.mission}</p>
              <Button href="/about" variant="ghost" className="mt-8">
                About the team
              </Button>
            </Reveal>
          </div>
          {verse && <ScriptureBlock reference={verse.reference} text={verse.text} />}
        </Container>
      </Section>

      {recentOutreach.length > 0 && (
        <Section className={place('outreach').className}>
          <Container>
            <SectionHeader
              eyebrow="Outreach"
              number={place('outreach').number}
              title="Where we are going, and what God has done"
              href="/outreach"
              more="All outreach"
            />
            <RevealGroup className="mt-10">
              {recentOutreach.map((item) => (
                <EventCard key={item.slug} item={item} />
              ))}
            </RevealGroup>
          </Container>
        </Section>
      )}

      <Section className={place('gallery').className}>
        <Container>
          <SectionHeader
            eyebrow="Gallery · Word Mission TV"
            number={place('gallery').number}
            title="Watch the mission"
            href="/gallery"
            more="All videos and photos"
          />
          <RevealGroup className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((video) => (
              <VideoCard key={video.slug} video={video} />
            ))}
          </RevealGroup>
        </Container>
      </Section>

      {devotional && (
        <Section className={place('word').className}>
          <Container className="grid gap-14 lg:grid-cols-[1fr_1.2fr]">
            <SectionHeading
              eyebrow="The Word"
              number={place('word').number}
              title="Today's devotion"
              description="A short word for students, every day."
            />
            <Reveal>
              <ScriptureBlock reference={devotional.verseRef} text={devotional.verseText} />
              <h3 className="mt-10 text-2xl font-bold">{devotional.title}</h3>
              <p className="mt-4 text-bone-dim">{devotional.body[0]}</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button href={`/word/devotionals/${devotional.slug}`} variant="ghost">
                  Read today&rsquo;s word
                </Button>
                <Button href="/word" variant="ghost">
                  More from The Word
                </Button>
              </div>
            </Reveal>
          </Container>
        </Section>
      )}

      {recentPosts.length > 0 && (
        <Section className={place('blog').className}>
          <Container>
            <SectionHeader eyebrow="Blog" number={place('blog').number} title="Stories and reflections" href="/blog" more="All posts" />
            <RevealGroup className="mt-10">
              {recentPosts.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </RevealGroup>
          </Container>
        </Section>
      )}

      {shopPicks.length > 0 && (
        <Section className={place('shop').className}>
          <Container>
            <SectionHeader
              eyebrow="Shop"
              number={place('shop').number}
              title="Wear the mission"
              href="/merch"
              more="Visit the shop"
            />
            <RevealGroup className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {shopPicks.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </RevealGroup>
          </Container>
        </Section>
      )}

      <Section>
        <Container>
          <Reveal className="on-photo grain surface-panel relative overflow-hidden bg-scrim p-10 lg:p-16">
            <Image
              src={teamInSchool}
              alt=""
              fill
              sizes="(min-width: 1280px) 1184px, 100vw"
              placeholder="blur"
              className="object-cover object-[60%_center]"
            />
            {/* Darker on the left, where the text sits, so the team member and
                the hall stay visible on the right. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-scrim via-scrim-mid via-60% to-scrim-mid lg:to-transparent"
            />
            <div className="relative">
              <p className="eyebrow">Support the Mission</p>
              <h2 className="mt-6 max-w-3xl text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
                Every gift sends the Gospel into another school
              </h2>
              <p className="mt-6 max-w-2xl text-bone-dim">{site.giving.message}</p>
              <div className="mt-6 flex flex-wrap gap-3 sm:mt-10 sm:gap-4">
                <Button href="/support" variant="give" size="lg" className="max-sm:px-4 max-sm:py-2.5 max-sm:text-sm">
                  Give now
                </Button>
                <Button href="/contact" variant="ghost" size="lg" className="max-sm:px-4 max-sm:py-2.5 max-sm:text-sm">
                  Invite us to your school
                </Button>
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}

/** A section title with a link to the full page beside it. */
function SectionHeader({
  eyebrow,
  number,
  title,
  href,
  more,
}: {
  eyebrow: string
  number: string
  title: string
  href: string
  more: string
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <SectionHeading eyebrow={eyebrow} number={number} title={title} />
      <Button href={href} variant="ghost">
        {more}
      </Button>
    </div>
  )
}
