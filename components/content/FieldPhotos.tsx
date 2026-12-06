import Image from 'next/image'
import type { FieldPhoto } from '@/lib/data'
import { RevealGroup } from '@/components/motion/Reveal'

function monthYear(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** The few photos the team picked from each approved visit report. */
export function FieldPhotos({ photos }: { photos: FieldPhoto[] }) {
  return (
    <RevealGroup as="ul" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((photo) => (
        <figure key={photo.src}>
          <div className="surface-media grain relative aspect-[4/3] overflow-hidden bg-ink-800">
            <Image
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="mt-3 text-sm">
            <span className="block font-semibold">{photo.place}</span>
            <span className="text-bone-dim">{monthYear(photo.visitDate)}</span>
          </figcaption>
        </figure>
      ))}
    </RevealGroup>
  )
}
