import { ShaderChunk } from 'three'

/**
 * AgX com o "look" de contraste médio-alto, como se usa no Blender em arquitetura: o AgX puro é
 * deliberadamente plano. Alterado na função do three, então a tela, o PDF e o pós-processamento coincidem.
 */
const KEY = 'vec3 AgXToneMapping( vec3 color )'
const src = ShaderChunk.tonemapping_pars_fragment
if (src.includes(KEY)) {
  ShaderChunk.tonemapping_pars_fragment = `${src.replace(KEY, 'vec3 AgXBase( vec3 color )')}
vec3 AgXToneMapping( vec3 color ) {
  vec3 c = pow( max( AgXBase( color ), vec3( 0. ) ), vec3( 1.32 ) ) * 1.12;
  float l = dot( c, vec3( .2126, .7152, .0722 ) );
  return clamp( mix( vec3( l ), c, 1.28 ), 0., 1. );
}
`
}
