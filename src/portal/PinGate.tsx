import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Delete } from 'lucide-react'
import { LogoMark } from '../components/Primitives'

/**
 * Trava de acesso da DEMONSTRAÇÃO.
 *
 * Não é segurança: o código roda no navegador e pode ser lido por quem abrir o
 * bundle. Serve para que a demo não fique exposta a quem cair na URL por acaso
 * e para que o acesso seja entregue pelo time comercial. Em produção, o acesso
 * é login com senha + 2FA (ou passkey), sessão no servidor e escopo por
 * proprietário (ver docs/gestao-hospedagem.md).
 */
const DEMO_CODE = '2020'
const KEY = 'msh-demo-unlocked'
const LENGTH = DEMO_CODE.length
const MAX_TRIES = 5
const LOCK_SECONDS = 30

const isUnlocked = () => {
  try { return sessionStorage.getItem(KEY) === '1' } catch { return false }
}

export default function PinGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(isUnlocked)
  const [digits, setDigits] = useState('')
  const [error, setError] = useState(false)
  const [tries, setTries] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const locked = lockedUntil > now

  useEffect(() => {
    if (!lockedUntil) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [lockedUntil])

  const press = useCallback((d: string) => {
    if (locked) return
    setError(false)
    setDigits((cur) => {
      if (cur.length >= LENGTH) return cur
      const next = cur + d
      if (next.length === LENGTH) {
        if (next === DEMO_CODE) {
          try { sessionStorage.setItem(KEY, '1') } catch { /* modo privado: vale só para esta aba */ }
          setTimeout(() => setOpen(true), 220)
        } else {
          setTimeout(() => {
            setError(true)
            setDigits('')
            setTries((n) => {
              const t = n + 1
              if (t >= MAX_TRIES) { setLockedUntil(Date.now() + LOCK_SECONDS * 1000); setNow(Date.now()); return 0 }
              return t
            })
          }, 180)
        }
      }
      return next
    })
  }, [locked])

  const back = useCallback(() => { setError(false); setDigits((c) => c.slice(0, -1)) }, [])

  useEffect(() => {
    if (open) return
    const on = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') back()
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [open, press, back])

  if (open) return <>{children}</>

  const remaining = Math.ceil((lockedUntil - now) / 1000)
  const status = locked
    ? `Muitas tentativas. Tente de novo em ${remaining} s.`
    : error
      ? `Código incorreto. ${MAX_TRIES - tries} ${MAX_TRIES - tries === 1 ? 'tentativa restante' : 'tentativas restantes'}.`
      : 'Digite o código de acesso de 4 dígitos que você recebeu do nosso time.'

  return (
    <div className="grid min-h-[100svh] bg-ink text-paper lg:grid-cols-[1fr_minmax(420px,520px)]">
      <section className="relative hidden overflow-hidden border-r border-white/10 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="h-9 w-9 text-paper" dark />
          <span className="text-sm font-semibold tracking-tight">Modular Swiss <span className="font-normal text-white/70">Host OS</span></span>
        </div>
        <div className="max-w-md">
          <p className="text-[44px] font-semibold leading-[0.95] tracking-[-0.03em]">
            Reservas, pagamentos, contas e notas fiscais da sua casa em um só sistema.
          </p>
          <p className="mt-6 text-sm leading-relaxed text-white/70">
            Esta é a demonstração do aplicativo do proprietário e da operação, com dados fictícios de seis casas do Bougainvillea, em Garanhuns.
          </p>
        </div>
        <GateArt />
      </section>

      <main className="flex flex-col items-center justify-center px-6 py-14">
        <div className="mb-10 flex items-center gap-3 lg:hidden">
          <LogoMark className="h-9 w-9 text-paper" dark />
          <span className="text-sm font-semibold tracking-tight">Modular Swiss <span className="font-normal text-white/70">Host OS</span></span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Acesso à demonstração</h1>
        <p role="status" aria-live="polite" className={`mt-3 min-h-10 max-w-xs text-center text-sm leading-relaxed ${error || locked ? 'text-[#ff9b9b]' : 'text-white/70'}`}>
          {status}
        </p>

        <div aria-hidden className={`mt-8 flex gap-4 ${error ? 'motion-safe:animate-[pin-shake_320ms_ease-in-out]' : ''}`}>
          {Array.from({ length: LENGTH }, (_, i) => (
            <span
              key={i}
              className={`grid h-14 w-11 place-items-end justify-center border-b-2 pb-2 transition-colors ${i < digits.length ? 'border-accent-light' : i === digits.length && !locked ? 'border-white/70' : 'border-white/20'}`}
            >
              <i className={`h-3 w-3 rounded-full transition-transform duration-150 ${i < digits.length ? 'scale-100 bg-paper' : 'scale-0 bg-paper'}`} />
            </span>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{digits.length} de {LENGTH} dígitos</p>

        <div className="mt-10 grid grid-cols-3 gap-3" role="group" aria-label="Teclado numérico">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <Key key={d} onClick={() => press(d)} disabled={locked}>{d}</Key>)}
          <span />
          <Key onClick={() => press('0')} disabled={locked}>0</Key>
          <Key onClick={back} disabled={locked || !digits.length} label="Apagar último dígito"><Delete size={20} aria-hidden /></Key>
        </div>

        <a href="/#contato" className="mt-10 text-xs text-white/70 underline-offset-4 hover:text-white hover:underline">Não tem o código? Fale com o time comercial</a>
      </main>
    </div>
  )
}

function Key({ children, onClick, disabled, label }: { children: ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid h-16 w-16 place-items-center rounded-full border border-white/15 text-2xl font-medium tabular-nums transition-colors hover:border-white/40 hover:bg-white/5 active:bg-white/10 disabled:opacity-30 sm:h-[72px] sm:w-[72px]"
    >
      {children}
    </button>
  )
}

/** Composição de fundo: o "recibo" de um pagamento dividido, em linhas finas */
function GateArt() {
  const parts = [{ w: 62, c: '#2f8a5f', l: 'Proprietário' }, { w: 13, c: '#c27a2c', l: 'Plataforma' }, { w: 14, c: '#3d6fc4', l: 'Canal' }, { w: 9, c: '#c94f6d', l: 'Limpeza' }, { w: 2, c: '#9a6ad6', l: 'Gateway' }]
  return (
    <figure aria-hidden className="max-w-md">
      <div className="flex gap-[2px]">
        {parts.map((p) => (
          <span key={p.l} style={{ flexGrow: p.w, flexBasis: 0 }} className="min-w-0">
            <span className="block h-2" style={{ background: p.c }} />
            {p.w > 10 && <span className="mt-3 block truncate text-[11px] text-white/70">{p.l}</span>}
          </span>
        ))}
      </div>
    </figure>
  )
}
