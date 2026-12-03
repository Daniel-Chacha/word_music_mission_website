import { Reveal } from '@/components/motion/Reveal'

export function ScriptureBlock({
  reference,
  text,
  className = '',
}: {
  reference: string
  text: string
  className?: string
}) {
  return (
    <Reveal
      as="figure"
      kind="fade"
      duration={1.2}
      amount={0.5}
      className={`relative pl-6 lg:pl-8 ${className}`}
    >
      {/* The gold rule at left draws down the verse as the words settle. */}
      <Reveal
        kind="drawY"
        as="span"
        amount={0.5}
        className="absolute inset-y-0 left-0 block w-0.5 bg-gold-500"
      />
      <blockquote className="scripture">{text}</blockquote>
      <figcaption className="eyebrow mt-4">{reference}</figcaption>
    </Reveal>
  )
}
