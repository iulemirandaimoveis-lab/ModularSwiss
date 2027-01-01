import { createContext, useContext } from 'react'
import * as THREE from 'three'
import type { Quality } from './quality'

/**
 * Reflexos do palco. Vidro, espelho e água leem a mesma captura do entorno (jardim, deck, céu),
 * tirada diante da fachada; enquanto ela não existe, usam um degradê com as cores do céu.
 * Os uniforms são compartilhados por referência: atualizar aqui atualiza todos os materiais do palco.
 */
export interface Fx {
  quality: Quality
  u: {
    fxProbe: { value: THREE.CubeTexture | null }
    fxProbeOn: { value: number }
    fxProbePos: { value: THREE.Vector3 }
    fxTop: { value: THREE.Color }
    fxHorizon: { value: THREE.Color }
    fxGround: { value: THREE.Color }
    fxTime: { value: number }
  }
  /** a captura está em andamento: refletores planos não podem renderizar a cena de novo */
  capturing: boolean
  /** até quando a cena está mudando (montagem, câmera): os reflexos planos acompanham */
  busyUntil: number
}

export function createFx(quality: Quality, top: string, horizon: string, ground: string): Fx {
  return {
    quality,
    capturing: false,
    busyUntil: 0,
    u: {
      fxProbe: { value: null },
      fxProbeOn: { value: 0 },
      fxProbePos: { value: new THREE.Vector3() },
      fxTop: { value: new THREE.Color(top) },
      fxHorizon: { value: new THREE.Color(horizon) },
      fxGround: { value: new THREE.Color(ground) },
      fxTime: { value: 0 },
    },
  }
}

export const FxCtx = createContext<Fx | null>(null)
export function useFx(): Fx {
  const fx = useContext(FxCtx)
  if (!fx) throw new Error('FxCtx ausente: o modelo precisa estar dentro de um palco')
  return fx
}

const REFLECT = /* glsl */ `
  uniform samplerCube fxProbe;
  uniform float fxProbeOn;
  uniform vec3 fxProbePos, fxTop, fxHorizon, fxGround;
  uniform float fxTime;
  // reflexo com correção de paralaxe: o raio encontra o chão ou um entorno a 45 m, não o infinito
  vec3 fxReflect(vec3 p, vec3 r) {
    vec3 g = r.y > 0. ? mix(fxHorizon, fxTop, pow(smoothstep(-.02, .6, r.y), .6)) : mix(fxHorizon, fxGround, smoothstep(0., .2, -r.y));
    float t = 45.;
    if (r.y < -.001) t = min(t, max(.05, (.45 - p.y) / r.y));
    vec3 c = textureCube(fxProbe, p + r * t - fxProbePos).rgb;
    return mix(g, min(c, vec3(14.)), fxProbeOn);
  }
`

const VERT = /* glsl */ `
  varying vec3 vW; varying vec3 vN;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

/** vidro duplo: reflete pouco de frente e muito de lado (Fresnel), sem perder o reflexo na parte transparente */
export function glassMaterial(fx: Fx, tint: string, body: number, name = 'glass') {
  return new THREE.ShaderMaterial({
    name,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...fx.u, tint: { value: new THREE.Color(tint) }, body: { value: body } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      varying vec3 vW; varying vec3 vN;
      uniform vec3 tint; uniform float body;
      ${REFLECT}
      void main() {
        vec3 V = normalize(vW - cameraPosition);
        vec3 N = normalize(vN);
        if (dot(N, V) > 0.) N = -N;
        // ondulação de vidro temperado: é o que separa um reflexo real de um espelho perfeito
        N = normalize(N + .006 * vec3(sin(vW.y * 2.1 + vW.x * .9) + sin(vW.x * 3.7), sin(vW.x * 1.7 - vW.y * 1.1), sin(vW.y * 2.9 + vW.z)));
        float F = .09 + .91 * pow(1. - clamp(-dot(V, N), 0., 1.), 5.);
        vec3 refl = fxReflect(vW, reflect(V, N));
        // o reflexo forte do sol precisa vencer a transparência
        float hot = smoothstep(1.5, 8., max(refl.r, max(refl.g, refl.b)));
        float a = F + (1. - F) * body;
        vec3 c = (refl * F + tint * .12 * (1. - F) * body) / max(a, .001);
        gl_FragColor = vec4(c, clamp(a + hot * .5, 0., 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** espelho do living: reflete o jardim que está diante da fachada */
export function mirrorMaterial(fx: Fx) {
  return new THREE.ShaderMaterial({
    name: 'mirror',
    uniforms: { ...fx.u },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      varying vec3 vW; varying vec3 vN;
      ${REFLECT}
      void main() {
        vec3 V = normalize(vW - cameraPosition);
        gl_FragColor = vec4(fxReflect(vW, reflect(V, normalize(vN))) * vec3(.9, .93, .92), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

const WATER_BODY = /* glsl */ `
  // ondulação fina da superfície
  vec2 ripple(vec2 p, float t) {
    vec2 d = vec2(0.);
    d += vec2(1., .6) * cos(dot(p, vec2(2.3, 1.4)) + t * 1.1);
    d += vec2(-.7, 1.) * cos(dot(p, vec2(-2.9, 3.6)) + t * 1.4) * .7;
    d += vec2(.4, -1.) * cos(dot(p, vec2(5.7, -6.1)) - t * 1.9) * .45;
    d += vec2(1., .2) * cos(dot(p, vec2(9.1, 7.3)) + t * 2.3) * .25;
    return d;
  }
  float caustic(vec2 p, float t) {
    vec2 q = p; float c = 0.;
    for (int i = 0; i < 3; i++) { q += .55 * sin(q.yx * 2.1 + t * (.5 + .2 * float(i)) + float(i) * 1.7); c += 1. / (1. + 14. * abs(sin(q.x * 2.3) * cos(q.y * 2.1))); }
    return pow(c / 3., 1.6);
  }
`

const waterUniforms = (fx: Fx, light: number, glow: number) => ({
  ...fx.u,
  light: { value: light },
  glow: { value: glow },
  color: { value: null },
  tDiffuse: { value: null },
  textureMatrix: { value: new THREE.Matrix4() },
})

const WATER_FRAG = (planar: boolean) => /* glsl */ `
  varying vec3 vW; varying vec3 vN;
  uniform float light; uniform float glow;
  ${planar ? 'varying vec4 vR; uniform sampler2D tDiffuse;' : ''}
  ${REFLECT}
  ${WATER_BODY}
  void main() {
    vec3 V = normalize(vW - cameraPosition);
    bool flat_ = vN.y > .5;
    vec2 p = flat_ ? vW.xz : vec2(vW.x * 2.5, vW.y * .8 + fxTime * 1.6);
    vec2 r = ripple(p, fxTime);
    vec3 N = normalize(flat_ ? vec3(r.x * .022, 1., r.y * .022) : vN + vec3(r * .05, 0.));
    float F = .02 + .98 * pow(1. - clamp(-dot(V, N), 0., 1.), 5.);
    // fundo revestido visto através da água, com a refração deslocando as juntas
    vec2 q = p + r * .035 + (flat_ ? V.xz / max(.25, -V.y) * .9 : vec2(0.));
    vec2 j = abs(fract(q * 2.) - .5);
    float joint = smoothstep(.47, .5, max(j.x, j.y));
    vec3 tile = mix(vec3(.045, .3, .36), vec3(.02, .16, .21), joint * .55);
    vec3 body = tile * (light * (.75 + 1.1 * caustic(q * .8, fxTime)) + glow * .5);
    vec3 refl;
    ${planar ? 'refl = min(texture2D(tDiffuse, vR.xy / vR.w + r * .006).rgb, vec3(14.));' : 'refl = fxReflect(vW, reflect(V, N));'}
    gl_FragColor = vec4(mix(body, refl, F), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/** água sem reflexo plano: lâmina da borda, spa e perfis econômicos */
export const waterMaterial = (fx: Fx, light: number, glow: number) =>
  new THREE.ShaderMaterial({ name: 'water', uniforms: waterUniforms(fx, light, glow), vertexShader: VERT, fragmentShader: WATER_FRAG(false) })

/** água da piscina com reflexo plano, no formato esperado pelo Reflector do three */
export const planarWaterShader = (fx: Fx, light: number, glow: number) => ({
  name: 'water',
  uniforms: waterUniforms(fx, light, glow),
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec3 vW; varying vec3 vN; varying vec4 vR;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.);
      vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vR = textureMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragmentShader: WATER_FRAG(true),
})
