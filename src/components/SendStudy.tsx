import { useEffect, useSyncExternalStore } from 'react'
import { Check, Download, Link2, Share2 } from 'lucide-react'
import { captureStore } from '../lib/capture'
import { studyMessage, whatsappUrl, type StudyDoc } from '../lib/studyShare'
import { SITE } from '../lib/site'

/**
 * Envio do estudo. Um clique abre o WhatsApp comercial com a mensagem pronta (resumo + link que
 * reabre o estudo no 3D) e baixa o PDF do estudo para anexar. O WhatsApp não aceita anexos por
 * link, então o PDF é baixado no mesmo gesto e a nota diz isso com clareza. Onde o navegador
 * compartilha arquivos (celulares), "Enviar PDF" abre a folha de compartilhamento com o PDF já anexado.
 */

type Phase = 'idle' | 'working' | 'sent' | 'error'
let phase: Phase = 'idle'
let note = ''
const subs = new Set<() => void>()
const setPhase = (p: Phase, n = '') => {
  phase = p
  note = n
  subs.forEach((f) => f())
}
const phaseStore = {
  subscribe(f: () => void) {
    subs.add(f)
    return () => subs.delete(f)
  },
  get: () => phase,
}

/** cache do PDF por configuração: gerado em segundo plano ao chegar na etapa, pronto no clique */
let cached: { key: string; file: File } | null = null
let pending: Promise<File> | null = null
let pendingKey = ''

function fileName(code: string) {
  return `Modular-Swiss-estudo-${code}.pdf`
}

type Shot = ReturnType<typeof captureStore.take>
const loadPdf = () => import('../lib/studyPdf')

/**
 * Gera o PDF. Com `shot`, usa essa foto (tirada no clique, com o 3D como o cliente o deixou) e
 * renova o cache; sem ela, reaproveita o PDF já pronto da mesma configuração (usado pelo
 * compartilhamento, que precisa responder dentro do gesto do usuário).
 */
async function buildFile(doc: StudyDoc, shot?: Shot): Promise<File> {
  const key = doc.url
  if (shot === undefined) {
    if (cached?.key === key) return cached.file
    if (pending && pendingKey === key) return pending
  }
  const photo = shot === undefined ? captureStore.take() : shot
  pendingKey = key
  const job = (async () => {
    const { buildStudyPdf } = await loadPdf()
    const blob = buildStudyPdf(doc, photo)
    const file = new File([blob], fileName(doc.code), { type: 'application/pdf' })
    cached = { key, file }
    return file
  })()
  pending = job
  try {
    return await job
  } finally {
    if (pending === job) pending = null
  }
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** abre o WhatsApp de forma síncrona (dentro do clique, sem bloqueio de pop-up) e baixa o PDF */
function sendToWhatsapp(doc: StudyDoc) {
  const url = whatsappUrl(studyMessage(doc))
  // sem 'noopener' na chamada: com ele o retorno é sempre null e não daria para detectar bloqueio
  const win = window.open(url, '_blank')
  if (win) win.opener = null
  else window.location.href = url
  // a foto sai agora, no clique: o PDF mostra exatamente o ângulo que o cliente escolheu
  const shot = captureStore.take()
  setPhase('working')
  buildFile(doc, shot)
    .then((file) => {
      download(file)
      setPhase('sent', `Mensagem pronta no WhatsApp. Anexe o PDF baixado (${file.name}) antes de enviar.`)
    })
    .catch(() => setPhase('sent', 'Mensagem pronta no WhatsApp. O PDF não pôde ser gerado agora: o link na mensagem reabre o estudo completo.'))
}

const canShareFiles = () => {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false
  try {
    return navigator.canShare({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] })
  } catch {
    return false
  }
}

export function SendStudyButton({ doc, compact = false, brand }: { doc: StudyDoc; compact?: boolean; brand?: string }) {
  const p = useSyncExternalStore(phaseStore.subscribe, phaseStore.get, phaseStore.get)
  return (
    <button
      type="button"
      onClick={() => sendToWhatsapp(doc)}
      style={brand ? { background: brand } : undefined}
      aria-describedby="envio-nota"
      className={`btn-primary min-h-11 shrink-0 ${compact ? '!px-4 !py-2.5' : 'w-full justify-center'}`}
    >
      <WhatsGlyph />
      {compact ? 'Enviar no WhatsApp' : 'Enviar estudo pelo WhatsApp'}
      {p === 'working' && <span className="sr-only">Gerando PDF</span>}
    </button>
  )
}

export default function SendStudy({ doc, brand }: { doc: StudyDoc; brand?: string }) {
  const p = useSyncExternalStore(phaseStore.subscribe, phaseStore.get, phaseStore.get)
  const share = canShareFiles()

  // prepara o PDF assim que a etapa aparece (e a cada mudança), para o clique ser instantâneo
  useEffect(() => {
    const t = window.setTimeout(() => {
      loadPdf()
        .then(() => buildFile(doc))
        .catch(() => {})
    }, 600)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- doc.url muda junto com a configuração
  }, [doc.url])

  // uma nova configuração invalida o aviso do envio anterior
  useEffect(() => {
    if (phaseStore.get() !== 'idle') setPhase('idle')
  }, [doc.url])

  const sharePdf = async () => {
    try {
      const file = await buildFile(doc)
      await navigator.share({ files: [file], title: `Estudo ${doc.code}`, text: studyMessage(doc) })
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setPhase('error', 'Não foi possível compartilhar. Use "Baixar PDF".')
    }
  }
  const downloadPdf = async () => {
    try {
      download(await buildFile(doc, captureStore.take()))
    } catch {
      setPhase('error', 'Não foi possível gerar o PDF neste navegador.')
    }
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(doc.url)
      setPhase('sent', 'Link copiado. Ele reabre este estudo exatamente como está.')
    } catch {
      setPhase('error', 'Não foi possível copiar. O link também vai na mensagem do WhatsApp.')
    }
  }

  return (
    <section aria-labelledby="envio-titulo" className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="envio-titulo" className="text-base font-semibold tracking-tight">
          Enviar para a equipe
        </h3>
        <span className="font-mono text-xs text-white/50" aria-label={`Código do estudo ${doc.code}`}>
          {doc.code}
        </span>
      </div>
      <p className="mt-1.5 text-sm text-white/65">
        Abre o WhatsApp da Modular Swiss com o resumo escrito e o link do estudo; o PDF com o 3D, o terreno e a estimativa é baixado
        para você anexar.
      </p>

      <div className="mt-4">
        <SendStudyButton doc={doc} brand={brand} />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        {share ? (
          <button type="button" onClick={sharePdf} className="btn-ghost min-h-11 justify-center !px-3 !py-2.5 text-white/85">
            <Share2 size={16} aria-hidden /> Enviar PDF
          </button>
        ) : (
          <button type="button" onClick={downloadPdf} className="btn-ghost min-h-11 justify-center !px-3 !py-2.5 text-white/85">
            <Download size={16} aria-hidden /> Baixar PDF
          </button>
        )}
        <button type="button" onClick={copyLink} className="btn-ghost min-h-11 justify-center !px-3 !py-2.5 text-white/85">
          <Link2 size={16} aria-hidden /> Copiar link
        </button>
      </div>

      <p id="envio-nota" role="status" aria-live="polite" className="mt-3 flex min-h-[1.25rem] gap-2 text-xs leading-relaxed text-white/60">
        {p === 'working' && 'Gerando o PDF do estudo…'}
        {(p === 'sent' || p === 'error') && (
          <>
            {p === 'sent' && <Check size={14} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />}
            {note}
          </>
        )}
        {p === 'idle' && (
          <>
            Prefere outro canal?{' '}
            <a href="#contato" className="underline decoration-white/30 underline-offset-2 hover:text-white">
              Envie pelo formulário
            </a>{' '}
            ou escreva para {SITE.email}.
          </>
        )}
      </p>
    </section>
  )
}

function WhatsGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  )
}
