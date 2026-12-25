/** Pre-rendered brain, for small placements and devices without WebGL. */
export function BrainStill({ className }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}images/brain.webp`} width={1100} height={618} alt="" className={className ?? 'mx-auto h-full w-auto max-w-full object-contain p-[4%]'} />
}
