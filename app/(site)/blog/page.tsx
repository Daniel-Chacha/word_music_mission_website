import type { Metadata } from 'next'
import { getCollection } from '@/lib/data'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { PostCard } from '@/components/content/PostCard'
import { RevealGroup } from '@/components/motion/Reveal'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Stories, reflections and teaching from the Word Mission Team.',
}

export default async function BlogPage() {
  const posts = await getCollection('posts')

  return (
    <Section>
      <Container className="intro">
        <p className="eyebrow">Blog</p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.5rem,6vw,4.5rem)] font-black leading-[0.98] tracking-[-0.02em]">
          From the mission field
        </h1>

        {posts.length === 0 ? (
          <p className="mt-14 text-bone-dim">The first posts are on their way. Check back soon.</p>
        ) : (
          <RevealGroup className="mt-14">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </RevealGroup>
        )}
      </Container>
    </Section>
  )
}
