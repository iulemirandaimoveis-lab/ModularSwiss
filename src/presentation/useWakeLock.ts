import { useEffect } from 'react'

/** mantém a tela acesa durante a conversa; o sistema solta a trava ao trocar de aba e ela é pedida de novo na volta */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const ask = async () => {
      if (document.hidden || !('wakeLock' in navigator)) return
      try {
        const l = await navigator.wakeLock.request('screen')
        if (gone) void l.release()
        else lock = l
      } catch {
        /* bateria fraca ou permissão negada: a apresentação segue sem a trava */
      }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [])
}
