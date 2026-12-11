"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  blobFragment,
  blobVertex,
  particleFragment,
  particleVertex,
} from "./shaders";

/**
 * Canh 3D cua hero. File nay (va three.js) chi tai SAU khi trang da ve xong,
 * xem hero-canvas.tsx. Khong bao gio nam trong bundle dau tien.
 */

type Theme = "dark" | "light";

const PALETTE: Record<
  Theme,
  { deep: string; mid: string; glow: string; dots: string; frame: string; irid: number }
> = {
  dark: {
    deep: "#06302c",
    mid: "#14b8a6",
    glow: "#5eead4",
    dots: "#5eead4",
    frame: "#2dd4bf",
    irid: 0.85,
  },
  light: {
    deep: "#0b4f4a",
    mid: "#2dd4bf",
    glow: "#99f6e4",
    dots: "#0f766e",
    frame: "#0f766e",
    irid: 0.55,
  },
};

/** Vi tri chuot va do cuon, doc tu window de canvas khong can pointer-events. */
type Input = { x: number; y: number; scroll: number };

function Blob({ theme, input, still }: { theme: Theme; input: React.RefObject<Input>; still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const colors = PALETTE[theme];

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.24 },
      uDeep: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uIrid: { value: 0.8 },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uDeep.value.set(colors.deep);
    uniforms.uMid.value.set(colors.mid);
    uniforms.uGlow.value.set(colors.glow);
    uniforms.uIrid.value = colors.irid;
  }, [colors, uniforms]);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    const { x, y } = input.current;
    if (!still) uniforms.uTime.value += delta;
    // Chuot lai gan -> be mat "song" manh hon mot chut.
    const energy = 0.22 + Math.min(Math.hypot(x, y), 1) * 0.1;
    uniforms.uAmp.value = THREE.MathUtils.damp(uniforms.uAmp.value, energy, 3, delta);
    mesh.current.rotation.y += delta * 0.08;
    mesh.current.rotation.x = THREE.MathUtils.damp(mesh.current.rotation.x, y * 0.35, 2.5, delta);
    mesh.current.rotation.z = THREE.MathUtils.damp(mesh.current.rotation.z, -x * 0.2, 2.5, delta);
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.05, 72]} />
      <shaderMaterial vertexShader={blobVertex} fragmentShader={blobFragment} uniforms={uniforms} />
    </mesh>
  );
}

/** Vanh khung hinh 16:9 xoay quanh blob — hinh anh cua mot cuon phim. */
function FilmRing({ theme, still }: { theme: Theme; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const COUNT = 18;
  const RADIUS = 1.95;

  const { edges, fill } = useMemo(() => {
    const plane = new THREE.PlaneGeometry(0.44, 0.2475);
    return { edges: new THREE.EdgesGeometry(plane), fill: plane };
  }, []);

  useEffect(() => () => {
    edges.dispose();
    fill.dispose();
  }, [edges, fill]);

  useFrame((_, delta) => {
    if (group.current && !still) group.current.rotation.y -= delta * 0.12;
  });

  const color = PALETTE[theme].frame;

  return (
    <group rotation={[0.42, 0, -0.18]}>
      <group ref={group}>
        {Array.from({ length: COUNT }, (_, i) => {
          const a = (i / COUNT) * Math.PI * 2;
          return (
            <group
              key={i}
              position={[Math.cos(a) * RADIUS, 0, Math.sin(a) * RADIUS]}
              rotation={[0, -a + Math.PI / 2, 0]}
            >
              <lineSegments geometry={edges}>
                <lineBasicMaterial color={color} transparent opacity={0.55} />
              </lineSegments>
              <mesh geometry={fill}>
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={i % 3 === 0 ? 0.16 : 0.05}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function Particles({ theme, still }: { theme: Theme; still: boolean }) {
  const points = useRef<THREE.Points>(null);
  const dpr = useThree((s) => s.viewport.dpr);
  const COUNT = 1600;

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    const scale = new Float32Array(COUNT);
    // PRNG co dinh: lan nao tai trang cung ra cung mot dam hat.
    let s = 7;
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < COUNT; i++) {
      const r = 1.9 + Math.pow(rand(), 0.6) * 3.4;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.75;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      seed[i] = rand();
      scale[i] = 0.4 + rand() * 1.1;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
    return g;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 26 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 1 },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uPixelRatio.value = dpr;
    uniforms.uColor.value.set(PALETTE[theme].dots);
    uniforms.uOpacity.value = theme === "dark" ? 0.9 : 0.75;
  }, [dpr, theme, uniforms]);

  useFrame((_, delta) => {
    if (still) return;
    uniforms.uTime.value += delta;
    if (points.current) points.current.rotation.y += delta * 0.025;
  });

  return (
    <points ref={points} geometry={geometry}>
      <shaderMaterial
        vertexShader={particleVertex}
        fragmentShader={particleFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        // Cong mau tren nen toi cho anh sang "chay"; nen sang thi tron thuong.
        blending={theme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
}

/** Camera nghieng theo chuot; ca cum lui ra va xoay khi cuon qua hero. */
function Rig({ input, children }: { input: React.RefObject<Input>; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const viewport = useThree((s) => s.viewport);
  const wide = viewport.aspect > 1.05;
  // Man ngang: dat cum 3D sang phai de chu ben trai doc duoc.
  const baseX = wide ? Math.min(viewport.width * 0.33, 3.4) : 0;
  const baseY = wide ? 0.1 : -1.1;
  const baseScale = wide ? 0.95 : 0.62;

  useFrame((state, delta) => {
    const { x, y, scroll } = input.current;
    const cam = state.camera;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, x * 0.55, 2.2, delta);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, y * 0.35, 2.2, delta);
    cam.lookAt(0, 0, 0);
    if (!group.current) return;
    const g = group.current;
    g.position.x = baseX;
    g.position.y = THREE.MathUtils.damp(g.position.y, baseY + scroll * 1.4, 4, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, scroll * 0.6, 4, delta);
    const sc = baseScale * (1 - scroll * 0.18);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, sc, 4, delta));
  });

  return <group ref={group}>{children}</group>;
}

export default function HeroScene({
  theme,
  active,
  still,
  onReady,
}: {
  theme: Theme;
  /** false khi hero ra khoi man hinh -> dung han vong render. */
  active: boolean;
  /** prefers-reduced-motion: ve dung yen, khong theo chuot. */
  still: boolean;
  onReady: () => void;
}) {
  const input = useRef<Input>({ x: 0, y: 0, scroll: 0 });

  useEffect(() => {
    if (still) return;
    const onMove = (e: PointerEvent) => {
      input.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      input.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      input.current.scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
    };
    onScroll();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, [still]);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6.8], fov: 42 }}
      frameloop={still ? "demand" : active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => onReady()}
      aria-hidden
    >
      <Rig input={input}>
        <Blob theme={theme} input={input} still={still} />
        <FilmRing theme={theme} still={still} />
        <Particles theme={theme} still={still} />
      </Rig>
    </Canvas>
  );
}
