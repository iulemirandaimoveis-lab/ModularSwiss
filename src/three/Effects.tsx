import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/**
 * Pós-processamento fotográfico (apenas em GPUs capazes, carregado sob demanda):
 * oclusão de ambiente para o contato das peças com o solo e entre módulos,
 * brilho suave só nas fitas de LED e luminárias, e o mesmo tone mapping ACES do renderizador no final —
 * o EffectComposer desliga o tone mapping do renderizador.
 */
export default function Effects({ ink }: { ink: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO halfRes quality="medium" aoRadius={2.2} distanceFalloff={0.9} intensity={ink ? 2.6 : 2.2} color="#0b0d10" />
      <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.2} intensity={ink ? 0.55 : 0.35} radius={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  )
}
