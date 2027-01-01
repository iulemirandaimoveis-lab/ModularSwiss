import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/** Acabamento de cinema no perfil alto: oclusão de ambiente nos encontros, brilho do sol e das luzes, bordas lisas. */
export default function Effects({ night }: { night: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={1.6} distanceFalloff={1} intensity={2.4} quality="medium" halfRes />
      <Bloom mipmapBlur intensity={night ? 0.75 : 0.35} luminanceThreshold={night ? 0.9 : 1.6} luminanceSmoothing={0.3} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
    </EffectComposer>
  )
}
