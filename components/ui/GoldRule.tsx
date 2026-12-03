import { Reveal } from '@/components/motion/Reveal'

/** Hairline section separator that draws itself in from the left. */
export function GoldRule({ className = '' }: { className?: string }) {
  return (
    <Reveal kind="drawX" className={className}>
      <hr className="h-px border-0 bg-rule" />
    </Reveal>
  )
}
