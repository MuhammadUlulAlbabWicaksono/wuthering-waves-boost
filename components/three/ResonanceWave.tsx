"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sceneState } from "@/lib/scene-state";
import { SCENE_COLORS } from "@/lib/scene-config";

const RIBBON_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;
  uniform float uPhase;
  uniform float uFreq;
  uniform float uAmp;
  uniform float uSpeed;
  varying vec2 vUv;
  varying float vCrest;

  void main() {
    vUv = uv;
    vec3 p = position;

    float xNorm = p.x * 0.14;
    float wave1 = sin(p.x * uFreq + uTime * uSpeed + uPhase + uScroll * 2.4) * uAmp;
    float wave2 = cos(p.x * (uFreq * 1.85) - uTime * (uSpeed * 0.72) + uPhase * 1.6) * (uAmp * 0.42);
    float harmonic = sin(p.x * 0.25 + uTime * 0.25 - uScroll * 1.4) * 0.35;

    // Gentle acoustic twist along ribbon width (vUv.y)
    float twist = (uv.y - 0.5) * 1.15;
    float zCurve = sin(p.x * (uFreq * 0.7) + uTime * (uSpeed * 0.6) + uPhase) * 0.75;

    p.y += wave1 + wave2 + harmonic + uPointer.y * 0.45 * (1.0 - abs(xNorm) * 0.35);
    p.z += zCurve + cos(p.x * 0.45 + uTime * 0.4 + uPhase) * twist * 0.55;
    p.x += uPointer.x * 0.35;

    vCrest = clamp((wave1 + wave2) / max(uAmp * 1.4, 0.001) * 0.5 + 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RIBBON_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uIntro;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vCrest;

  void main() {
    // Horizontal edge feathering so ribbons emerge cleanly from dark obsidian
    float edgeX = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);

    // Acoustic silk band: soft body + luminous fine resonance filament along center
    float band = sin(vUv.y * 3.14159265);
    float softSilk = pow(band, 2.4) * 0.26;
    float coreLine = pow(band, 16.0) * 0.68;

    // Subtle traveling resonance pulse along the ribbon
    float pulse = 0.78 + 0.22 * sin(vUv.x * 10.0 - uTime * 1.1 + uPhase);

    vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.65 + vCrest * 0.35, 0.0, 1.0));
    float alpha = (softSilk + coreLine) * edgeX * uOpacity * pulse * uIntro;

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

const SPARK_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  attribute float aSeed;
  attribute float aPhase;
  varying float vSeed;

  void main() {
    vec3 p = position;
    p.y += sin(p.x * 0.42 + uTime * 0.55 + aPhase + uScroll * 2.2) * 0.62;
    p.y += cos(p.x * 0.85 - uTime * 0.4 + aSeed * 12.0) * 0.22;
    p.z += sin(p.x * 0.3 + uTime * 0.35 + aPhase) * 0.55;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min((0.55 + aSeed * 1.25) * 14.0 * uPixelRatio / -mv.z, 14.0 * uPixelRatio);
    vSeed = aSeed;
  }
`;

const SPARK_FRAG = /* glsl */ `
  uniform vec3 uGold;
  uniform vec3 uTeal;
  uniform float uIntro;
  varying float vSeed;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.6);
    vec3 col = mix(uTeal, uGold, step(0.45, vSeed));
    gl_FragColor = vec4(col, glow * 0.42 * uIntro);
    #include <colorspace_fragment>
  }
`;

interface RibbonSpec {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  colorA: string;
  colorB: string;
  opacity: number;
  phase: number;
  freq: number;
  amp: number;
  speed: number;
}

const RIBBONS: RibbonSpec[] = [
  {
    id: "gold-primary",
    position: [0, 0.35, -0.4],
    rotation: [-0.22, 0.08, -0.06],
    colorA: SCENE_COLORS.gold,
    colorB: SCENE_COLORS.ember,
    opacity: 0.44,
    phase: 0.0,
    freq: 0.42,
    amp: 0.68,
    speed: 0.52,
  },
  {
    id: "teal-counter",
    position: [0, -0.45, -1.1],
    rotation: [0.18, -0.06, 0.05],
    colorA: SCENE_COLORS.teal,
    colorB: SCENE_COLORS.gold,
    opacity: 0.34,
    phase: 2.1,
    freq: 0.36,
    amp: 0.58,
    speed: 0.44,
  },
  {
    id: "harmonic-crest",
    position: [0, 0.0, -1.9],
    rotation: [-0.08, 0.04, 0.02],
    colorA: SCENE_COLORS.teal,
    colorB: SCENE_COLORS.ember,
    opacity: 0.24,
    phase: 4.2,
    freq: 0.52,
    amp: 0.48,
    speed: 0.36,
  },
];

function createSparkGeometry(count: number) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const phases = new Float32Array(count);

  // Deterministic pseudo-random distribution along the resonance corridor
  let s = 4219;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 19;
    const y = (rand() - 0.5) * 3.4;
    const z = -0.3 - rand() * 3.2;
    positions.set([x, y, z], i * 3);
    seeds[i] = rand();
    phases[i] = rand() * Math.PI * 2;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  return g;
}

function WaveRibbon({ spec }: { spec: RibbonSpec }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(20, 1.95, 136, 12), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uIntro: { value: 0 },
      uPhase: { value: spec.phase },
      uFreq: { value: spec.freq },
      uAmp: { value: spec.amp },
      uSpeed: { value: spec.speed },
      uOpacity: { value: spec.opacity },
      uColorA: { value: new THREE.Color(spec.colorA) },
      uColorB: { value: new THREE.Color(spec.colorB) },
    }),
    [spec],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    const m = matRef.current;
    if (!m) return;
    const u = m.uniforms;
    u.uTime.value += delta;
    u.uIntro.value = THREE.MathUtils.damp(u.uIntro.value, 1, 2.2, delta);
    u.uScroll.value = THREE.MathUtils.damp(u.uScroll.value, sceneState.scroll, 4.5, delta);
    u.uPointer.value.x = THREE.MathUtils.damp(u.uPointer.value.x, sceneState.px, 3.2, delta);
    u.uPointer.value.y = THREE.MathUtils.damp(u.uPointer.value.y, sceneState.py, 3.2, delta);
  });

  return (
    <mesh geometry={geometry} position={spec.position} rotation={spec.rotation} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={RIBBON_VERT}
        fragmentShader={RIBBON_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export function ResonanceWave({ sparkCount }: { sparkCount: number }) {
  const sparkMatRef = useRef<THREE.ShaderMaterial>(null);
  const sparkGeo = useMemo(() => createSparkGeometry(sparkCount), [sparkCount]);

  const sparkUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uIntro: { value: 0 },
      uPixelRatio: { value: 1 },
      uGold: { value: new THREE.Color(SCENE_COLORS.gold) },
      uTeal: { value: new THREE.Color(SCENE_COLORS.teal) },
    }),
    [],
  );

  useEffect(() => () => sparkGeo.dispose(), [sparkGeo]);

  useFrame((state, delta) => {
    const m = sparkMatRef.current;
    if (m) {
      m.uniforms.uTime.value += delta;
      m.uniforms.uPixelRatio.value = state.viewport.dpr;
      m.uniforms.uIntro.value = THREE.MathUtils.damp(m.uniforms.uIntro.value, 1, 2, delta);
      m.uniforms.uScroll.value = THREE.MathUtils.damp(m.uniforms.uScroll.value, sceneState.scroll, 4.5, delta);
    }

    // Subtle cinematic camera parallax
    const cam = state.camera;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, sceneState.px * 0.45, 2.8, delta);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, 0.2 + sceneState.py * 0.3 - sceneState.scroll * 0.35, 2.8, delta);
    cam.lookAt(0, 0, -0.8);
  });

  return (
    <group>
      {RIBBONS.map((spec) => (
        <WaveRibbon key={spec.id} spec={spec} />
      ))}
      <points geometry={sparkGeo} frustumCulled={false}>
        <shaderMaterial
          ref={sparkMatRef}
          vertexShader={SPARK_VERT}
          fragmentShader={SPARK_FRAG}
          uniforms={sparkUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
