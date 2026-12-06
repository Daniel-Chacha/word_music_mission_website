import type { MetadataRoute } from 'next'
import { getCollection, getSite } from '@/lib/data'
import { collections } from '@/lib/cms/collections'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSite()
  const staticPaths = [
    '',
    '/about',
    '/gallery',
    '/word',
    '/word/devotionals',
    '/word/bible-studies',
    '/word/sermons',
    '/word/notes',
    '/outreach',
    '/blog',
    '/merch',
    '/support',
    '/contact',
  ]

  // Every collection with its own public page contributes one URL per entry.
  const dynamicPaths = (
    await Promise.all(
      collections
        .filter((c) => c.publicPath)
        .map(async (c) => {
          const items = (await getCollection(c.key)) as unknown as Record<string, string>[]
          return items.map((item) => c.publicPath!.replace(':slug', item[c.keyField]))
        }),
    )
  ).flat()

  return [...staticPaths, ...dynamicPaths].map((path) => ({
    url: `${site.url}${path}`,
    lastModified: new Date(),
  }))
}
