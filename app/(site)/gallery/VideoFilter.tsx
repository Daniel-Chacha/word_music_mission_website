'use client'

import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import type { Video, VideoCategory } from '@/content/types'
import { VIDEO_CATEGORY_LABELS } from '@/content/videos'
import { VideoCard } from '@/components/content/VideoCard'
import { EASE_OUT } from '@/components/motion/Reveal'

type Filter = VideoCategory | 'all'

export function VideoFilter({ videos }: { videos: Video[] }) {
  const [filter, setFilter] = useState<Filter>('all')

  const categories = Object.keys(VIDEO_CATEGORY_LABELS) as VideoCategory[]
  const shown = filter === 'all' ? videos : videos.filter((v) => v.category === filter)

  return (
    <>
      <LayoutGroup id="video-filter">
        <div role="group" aria-label="Filter videos by category" className="flex flex-wrap gap-3">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </FilterButton>
          {categories.map((category) => (
            <FilterButton
              key={category}
              active={filter === category}
              onClick={() => setFilter(category)}
            >
              {VIDEO_CATEGORY_LABELS[category]}
            </FilterButton>
          ))}
        </div>
      </LayoutGroup>

      {/* Cards that stay slide to their new places; the rest fade out and in. */}
      <motion.div layout className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((video) => (
            <motion.div
              key={video.slug}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <VideoCard video={video} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {shown.length === 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-14 text-bone-dim"
          >
            No videos in this category yet. Check back soon.
          </motion.p>
        )}
      </AnimatePresence>
    </>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative isolate border px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
        active
          ? 'border-gold-500 text-ink-900'
          : 'border-rule-strong text-bone-dim hover:border-gold-500 hover:text-gold-300'
      }`}
    >
      {/* One copper fill shared by every chip, so it slides to the one picked. */}
      {active && (
        <motion.span
          layoutId="active-chip"
          aria-hidden="true"
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          className="absolute inset-0 -z-10 bg-gold-500"
        />
      )}
      <span className="relative">{children}</span>
    </button>
  )
}
