import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GPUComputationRenderer } from 'three-stdlib';

import {
  initPositionTexture,
  initVelocityTexture,
} from '../utils/initDataTexture';
import positionShader from '../gpu/simulation.frag?raw';
import velocityShader from '../gpu/velocity.frag?raw';
import vertexShader from '../gpu/particles.vert?raw';
import fragmentShader from '../gpu/particles.frag?raw';

const SIZE = 256;

// ---------------------------------------------------------------------------
// Variant presets
// ---------------------------------------------------------------------------

interface VariantConfig {
  colorStart: string;
  colorEnd: string;
  /** Per-frame velocity nudge — y > 0 rises, y < 0 falls */
  drift: [number, number];
  /** Horizontal turbulence strength */
  wobble: number;
  /** Velocity multiplier per frame — lower = faster decay */
  damping: number;
  speedMin: number;
  speedMax: number;
  /** Added to age each frame — higher = shorter lifetime */
  agingRate: number;
  /** Point size at age 0 */
  sizeStart: number;
  /** Additional size added by the time age reaches 1 */
  sizeGrowth: number;
  /** Base opacity multiplier */
  alpha: number;
}

const VARIANTS: Record<string, VariantConfig> = {
  smoke: {
    colorStart: '#fff5e6',
    colorEnd: '#999999',
    drift: [0, 0.00015], // rises gently
    wobble: 0.0006,
    damping: 0.988,
    speedMin: 0.005,
    speedMax: 0.028,
    agingRate: 0.007, // ~143 frame lifetime
    sizeStart: 1.5,
    sizeGrowth: 10.0, // puffs expand as they rise
    alpha: 0.7,
  },
  ink: {
    colorStart: '#ffffff',
    colorEnd: '#5533ff',
    drift: [0, 0.00003], // almost no drift — ink suspends in place
    wobble: 0.0002, // minimal turbulence for clean tendrils
    damping: 0.965, // slows quickly → tight, close cloud
    speedMin: 0.003,
    speedMax: 0.016,
    agingRate: 0.005, // ~200 frame lifetime — ink lingers
    sizeStart: 1.0,
    sizeGrowth: 3.0, // stays tight, barely expands
    alpha: 0.9,
  },
  water: {
    colorStart: '#e0f4ff',
    colorEnd: '#0088ff',
    drift: [0, -0.00012], // falls slightly — droplets obey gravity
    wobble: 0.0052, // splashy horizontal variation
    damping: 0.972,
    speedMin: 0.01,
    speedMax: 0.042, // fast spray
    agingRate: 0.013, // ~77 frame lifetime — droplets are brief
    sizeStart: 1.0,
    sizeGrowth: 4.0,
    alpha: 0.5,
  },
};

// ---------------------------------------------------------------------------

type GPUVariable = ReturnType<GPUComputationRenderer['addVariable']>;

export type ParticleVariant = keyof typeof VARIANTS;

interface Props {
  variant?: ParticleVariant;
  /** Override the birth color from the variant */
  colorStart?: THREE.ColorRepresentation;
  /** Override the death color from the variant */
  colorEnd?: THREE.ColorRepresentation;
}

export default function FluidParticles({
  variant = 'smoke',
  colorStart,
  colorEnd,
}: Props) {
  const cfg = VARIANTS[variant];

  const resolvedStart = colorStart ?? cfg.colorStart;
  const resolvedEnd = colorEnd ?? cfg.colorEnd;

  const { gl, viewport } = useThree();

  const gpuRef = useRef<{
    gpuCompute: GPUComputationRenderer;
    posVar: GPUVariable;
    velVar: GPUVariable;
  } | null>(null);

  const mouseRef = useRef(new THREE.Vector3(9999, 9999, 0));
  const lastMoveRef = useRef(0);
  const activityRef = useRef(0);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const xNDC = (e.clientX / window.innerWidth) * 2 - 1;
      const yNDC = -(e.clientY / window.innerHeight) * 2 + 1;
      mouseRef.current.set(
        (xNDC * viewport.width) / 2,
        (yNDC * viewport.height) / 2,
        0,
      );
      lastMoveRef.current = performance.now();
    };
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, [viewport.width, viewport.height]);

  // --- init GPU (once) ---
  useEffect(() => {
    const gpuCompute = new GPUComputationRenderer(SIZE, SIZE, gl);

    const posVar = gpuCompute.addVariable(
      'texturePosition',
      positionShader,
      initPositionTexture(SIZE),
    );
    const velVar = gpuCompute.addVariable(
      'textureVelocity',
      velocityShader,
      initVelocityTexture(SIZE),
    );

    gpuCompute.setVariableDependencies(posVar, [posVar, velVar]);
    gpuCompute.setVariableDependencies(velVar, [posVar, velVar]);

    posVar.material.uniforms.uMouse = { value: mouseRef.current };
    posVar.material.uniforms.uAgingRate = { value: cfg.agingRate };

    velVar.material.uniforms.uTime = { value: 0 };
    velVar.material.uniforms.uDrift = {
      value: new THREE.Vector2(...cfg.drift),
    };
    velVar.material.uniforms.uWobble = { value: cfg.wobble };
    velVar.material.uniforms.uDamping = { value: cfg.damping };
    velVar.material.uniforms.uSpeedMin = { value: cfg.speedMin };
    velVar.material.uniforms.uSpeedMax = { value: cfg.speedMax };

    const error = gpuCompute.init();
    if (error) console.error(error);

    gpuRef.current = { gpuCompute, posVar, velVar };
    // cfg is stable per render — variant changes are handled by key prop on the parent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  // --- geometry ---
  const geometry = useMemo(() => {
    const count = SIZE * SIZE;
    const positions = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);

    let i = 0;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        uvs.set([x / SIZE, y / SIZE], i * 2);
        i++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geo;
  }, []);

  // --- material ---
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uPositions: { value: null },
          uColorStart: { value: new THREE.Color(resolvedStart) },
          uColorEnd: { value: new THREE.Color(resolvedEnd) },
          uActivity: { value: 0 },
          uAlpha: { value: cfg.alpha },
          uSizeStart: { value: cfg.sizeStart },
          uSizeGrowth: { value: cfg.sizeGrowth },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    material.uniforms.uColorStart.value.set(resolvedStart);
    material.uniforms.uColorEnd.value.set(resolvedEnd);
  }, [resolvedStart, resolvedEnd, material]);

  // --- frame loop ---
  useFrame((state) => {
    if (!gpuRef.current) return;
    const { gpuCompute, posVar, velVar } = gpuRef.current;

    const moving = performance.now() - lastMoveRef.current < 150;
    activityRef.current = THREE.MathUtils.lerp(
      activityRef.current,
      moving ? 1 : 0,
      moving ? 0.12 : 0.03,
    );
    material.uniforms.uActivity.value = activityRef.current;

    posVar.material.uniforms.uMouse.value.copy(mouseRef.current);
    velVar.material.uniforms.uTime.value = state.clock.elapsedTime;

    gpuCompute.compute();

    material.uniforms.uPositions.value =
      gpuCompute.getCurrentRenderTarget(posVar).texture;
  });

  return <points geometry={geometry} material={material} />;
}
