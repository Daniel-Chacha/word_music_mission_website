import Image from 'next/image'
import Link from 'next/link'
import type { BlogPost } from '@/content/types'
import { formatDate } from '@/lib/format'

export function PostCard({ post }: { post: BlogPost }) {
  return (
    <article className="group border-t border-rule py-8 sm:grid sm:grid-cols-[1fr_14rem] sm:gap-10">
      <div>
        <p className="text-sm text-bone-dim">
          {formatDate(post.date)} · {post.author}
        </p>
        <h2 className="mt-3 text-2xl font-bold leading-snug">
          <Link href={`/blog/${post.slug}`} className="transition-colors group-hover:text-gold-300">
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 max-w-2xl text-bone-dim">{post.excerpt}</p>
      </div>
      {post.cover && (
        <Link
          href={`/blog/${post.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="surface-media relative mt-6 block aspect-[4/3] overflow-hidden bg-ink-800 sm:mt-0"
        >
          <Image
            src={post.cover.src}
            alt=""
            fill
            sizes="(min-width: 640px) 14rem, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
      )}
    </article>
  )
}
