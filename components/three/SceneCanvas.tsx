"use client";

import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { ResonanceWave } from "./ResonanceWave";
import { sceneState } from "@/lib/scene-state";

export default function SceneCanvas({ sparkCount }: { sparkCount: number }) {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      sceneState.px = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      sceneState.scroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };
    onScroll();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 6.8], fov: 46, near: 0.1, far: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ResonanceWave sparkCount={sparkCount} />
      </Canvas>
    </div>
  );
}
