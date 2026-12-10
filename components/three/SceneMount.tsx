"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { RESONANCE_SPARKS } from "@/lib/scene-config";

const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function SceneMount() {
  const [sparkCount, setSparkCount] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Nonaktif di mobile (< 768px) & reduced-motion demi performa 60fps + keterbacaan optimal
    if (reduced || window.innerWidth < 768 || !supportsWebGL()) return;

    const isTablet = window.innerWidth < 1024 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const start = () => setSparkCount(isTablet ? RESONANCE_SPARKS.tablet : RESONANCE_SPARKS.desktop);

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(start, 300);
    return () => clearTimeout(t);
  }, []);

  if (!sparkCount) return null;

  return <SceneCanvas sparkCount={sparkCount} />;
}
