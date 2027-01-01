import type { ReactNode } from 'react'
import type { FitKind } from '../lib/chalet'

// eslint-disable-next-line react-refresh/only-export-components -- constante de cor ao lado do título do roteiro
export const FIT_TONE: Record<FitKind, string> = { cabe: '#8fd0a8', ajuste: '#f2c46d', pequeno: '#f0a49e' }

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="text-[clamp(30px,4vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em]">{children}</h2>
}
