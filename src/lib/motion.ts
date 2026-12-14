import { useReducedMotion } from 'motion/react'

export const EASE = [0.22, 1, 0.36, 1] as const

/** WebGL disponível e usuário não pediu movimento reduzido */
export function useMotionPrefs() {
  const reduce = useReducedMotion() ?? false
  return { reduce }
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
