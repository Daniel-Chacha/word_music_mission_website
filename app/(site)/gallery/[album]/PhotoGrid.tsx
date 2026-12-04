'use client'

import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import type { Photo } from '@/content/types'
import { PhotoCard } from '@/components/content/PhotoCard'
import { Lightbox } from '@/components/media/Lightbox'
import { RevealGroup } from '@/components/motion/Reveal'

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <>
      <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => (
          <PhotoCard key={index} photo={photo} index={index} onOpen={setOpenIndex} />
        ))}
      </RevealGroup>

      {/* Kept inside AnimatePresence so the lightbox can fade out on close. */}
      <AnimatePresence>
        {openIndex !== null && (
          <Lightbox
            photos={photos}
            startIndex={openIndex}
            onClose={() => setOpenIndex(null)}
          />
        )}
      </AnimatePresence>
    </>
  )
}
