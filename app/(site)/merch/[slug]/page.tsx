import type { Metadata } from 'next'
import { getCollection, getEntry } from '@/lib/data'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { Container } from '@/components/layout/Container'
import { Section } from '@/components/layout/Section'
import { Button } from '@/components/ui/Button'
import { AddToCart } from '@/components/commerce/AddToCart'
import { Reveal, RevealGroup } from '@/components/motion/Reveal'

export async function generateStaticParams() {
  const products = await getCollection('products')
  return products.map((product) => ({ slug: product.slug }))
}

export async function generateMetadata(
  props: PageProps<'/merch/[slug]'>,
): Promise<Metadata> {
  const { slug } = await props.params
  const product = await getEntry('products', slug)
  if (!product) return {}
  return { title: product.name, description: product.description }
}

export default async function ProductPage(props: PageProps<'/merch/[slug]'>) {
  const { slug } = await props.params
  const product = await getEntry('products', slug)
  if (!product) notFound()

  return (
    <Section>
      <Container className="grid gap-14 lg:grid-cols-2">
        <div className="surface-media grain relative aspect-square overflow-hidden bg-ink-800">
          <Image
            src={product.images[0].src}
            alt={product.images[0].alt}
            width={product.images[0].width}
            height={product.images[0].height}
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
            className="h-full w-full object-cover"
          />
        </div>

        <div className="intro">
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
            {product.name}
          </h1>
          <p className="mt-6 text-bone-dim">{product.description}</p>

          <AddToCart product={product} />

          <RevealGroup
            as="ul"
            className="mt-12 border-t border-rule pt-6"
            itemClassName="border-b border-ink-600 py-3 text-sm text-bone-dim"
          >
            {product.details}
          </RevealGroup>

          <Reveal className="mt-10">
            <Button href="/merch" variant="ghost">
              All products
            </Button>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
