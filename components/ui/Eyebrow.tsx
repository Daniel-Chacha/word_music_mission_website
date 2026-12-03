import { Reveal } from '@/components/motion/Reveal'

export function Eyebrow({
  number,
  children,
}: {
  number?: string
  children: React.ReactNode
}) {
  return (
    <p className="eyebrow flex items-center gap-3">
      {number && <span className="text-gold-700">{number}</span>}
      {number && (
        <Reveal kind="drawX" as="span" delay={0.25} className="block h-px w-6 bg-gold-700" />
      )}
      <span>{children}</span>
    </p>
  )
}
