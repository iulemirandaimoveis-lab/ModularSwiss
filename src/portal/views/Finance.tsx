import { motion } from 'motion/react'
import { Check, Clock3, Lock } from 'lucide-react'
import { CONTRACT_VALUE, PAYMENTS, SCHEDULE } from '../data'
import { Panel } from '../ui'
import { brl } from '../../lib/site'

export default function Finance() {
  const paid = PAYMENTS.filter((p) => p.status === 'pago').reduce((s, p) => s + p.share, 0)
  const released = PAYMENTS.filter((p) => p.status === 'liberado').reduce((s, p) => s + p.share, 0)
  const next = PAYMENTS.find((p) => p.status === 'liberado')

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Panel className="xl:col-span-8">
        <p className="text-[13px] text-white/50">Você só paga pelo que já foi construído e vistoriado.</p>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          {[
            ['Pago até hoje', paid, 'text-white'],
            ['Obra executada', SCHEDULE.physical, 'text-signal'],
            ['Liberado para pagar', released, 'text-amber'],
          ].map(([l, v, c]) => (
            <div key={l as string}>
              <p className="text-[12px] text-white/45">{l}</p>
              <p className={`tabular mt-1 text-[30px] font-light leading-none ${c}`}>{Math.round((v as number) * 100)}%</p>
              <p className="tabular mt-1 text-[13px] text-white/45">{brl(CONTRACT_VALUE * (v as number))}</p>
            </div>
          ))}
        </div>
        <div className="relative mt-6 h-3 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div className="absolute inset-y-0 left-0 bg-white/45" initial={{ width: 0 }} animate={{ width: `${paid * 100}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
          <div className="absolute inset-y-0 w-0.5 bg-signal" style={{ left: `${SCHEDULE.physical * 100}%` }} />
        </div>
        <p className="mt-2 text-[12px] text-white/40">Barra: pago. Marca verde: obra executada. O pagamento nunca passa à frente da obra.</p>
      </Panel>

      <Panel title="Próximo pagamento" className="xl:col-span-4">
        {next ? (
          <>
            <p className="tabular text-[28px] font-light text-white">{brl(CONTRACT_VALUE * next.share)}</p>
            <p className="mt-1 text-[14px] text-white/70">{next.name} · vence {next.date}</p>
            <p className="mt-3 flex items-start gap-2 text-[13px] text-white/50"><Check size={14} className="mt-0.5 text-signal" /> Liberado por: {next.trigger}</p>
            <button className="mt-5 w-full rounded-full bg-white py-3 text-[14px] font-medium text-void transition hover:bg-signal">Pagar com Pix</button>
          </>
        ) : (
          <p className="text-[14px] text-white/60">Nenhum pagamento liberado agora. O próximo depende do próximo marco da obra.</p>
        )}
      </Panel>

      <Panel title="Pagamentos por marco" aside={`Contrato ${brl(CONTRACT_VALUE)}`} pad={false} className="xl:col-span-12">
        <ol>
          {PAYMENTS.map((p, i) => {
            const Icon = p.status === 'pago' ? Check : p.status === 'liberado' ? Clock3 : Lock
            const tone = p.status === 'pago' ? 'text-signal bg-signal/10' : p.status === 'liberado' ? 'text-amber bg-amber/10' : 'text-white/35 bg-white/5'
            return (
              <li key={p.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-rule/60 px-5 py-4 last:border-0 md:grid-cols-[auto_1fr_1fr_170px_130px]">
                <span className={`grid h-8 w-8 place-items-center rounded-full ${tone}`}><Icon size={14} /></span>
                <span>
                  <span className="block text-[14px] text-white"><span className="tabular text-white/35">{i + 1}.</span> {p.name}</span>
                  <span className="block text-[12px] text-white/40 md:hidden">{p.trigger}</span>
                </span>
                <span className="hidden text-[13px] text-white/50 md:block">{p.trigger}</span>
                <span className="hidden text-[13px] first-letter:uppercase text-white/50 md:block">{p.status} · {p.date}</span>
                <span className="tabular text-right text-[14px] text-white">{brl(CONTRACT_VALUE * p.share)}</span>
              </li>
            )
          })}
        </ol>
      </Panel>
    </div>
  )
}
