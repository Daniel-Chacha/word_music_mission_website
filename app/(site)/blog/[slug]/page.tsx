import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getCollection, getEntry } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Markdown } from '@/components/content/Markdown'
import { ReadingProgress } from '@/components/motion/ReadingProgress'
import { Reveal } from '@/components/motion/Reveal'

export async function generateStaticParams() {
  const posts = await getCollection('posts')
  return posts.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata(props: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params
  const post = await getEntry('posts', slug)
  if (!post) return {}
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      images: post.cover ? [{ url: post.cover.src, alt: post.cover.alt }] : undefined,
    },
  }
}

export default async function BlogPostPage(props: PageProps<'/blog/[slug]'>) {
  const { slug } = await props.params
  const post = await getEntry('posts', slug)
  if (!post) notFound()

  return (
    <>
      <ReadingProgress />
      <Section>
        <Container className="intro max-w-3xl">
          <p className="text-sm text-bone-dim">
            {formatDate(post.date)} · {post.author}
          </p>
          <h1 className="mt-6 text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
            {post.title}
          </h1>
          {post.tags && post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          )}

          {post.cover && (
            <figure className="mt-10">
              <div className="surface-media relative overflow-hidden bg-ink-800">
                <Image
                  src={post.cover.src}
                  alt={post.cover.alt}
                  width={post.cover.width}
                  height={post.cover.height}
                  sizes="(min-width: 768px) 48rem, 100vw"
                  preload
                  className="h-auto w-full"
                />
              </div>
              {post.cover.caption && (
                <figcaption className="mt-3 text-sm text-bone-dim">{post.cover.caption}</figcaption>
              )}
            </figure>
          )}

          <div className="mt-10">
            <Markdown>{post.body}</Markdown>
          </div>

          <Reveal className="mt-14">
            <Button href="/blog" variant="ghost">
              All posts
            </Button>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
