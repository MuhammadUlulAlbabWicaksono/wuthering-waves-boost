"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GlassRevealApiao } from "@/components/ui/liquid-glass-logo-reveal";

const INTRO_STORAGE_KEY = "apiao_intro_seen_v1";
const SAFETY_DISMISS_MS = 3600;

function subscribeNoop() {
  return () => {};
}

function getClientShouldPlay(): boolean {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

function getServerShouldPlay(): boolean {
  return false;
}

export function ApiaoIntroReveal() {
  const shouldPlayInitially = useSyncExternalStore(
    subscribeNoop,
    getClientShouldPlay,
    getServerShouldPlay,
  );
  const [dismissed, setDismissed] = useState(false);

  const visible = shouldPlayInitially && !dismissed;

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // ignore storage quota / private mode
    }
    setDismissed(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(dismiss, SAFETY_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [visible, dismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="apiao-liquid-glass-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#090B10]"
          aria-label="Pembukaan logo Apiao Boost"
        >
          <GlassRevealApiao
            loop={false}
            speed={1.25}
            onComplete={dismiss}
            onClick={dismiss}
            className="h-full w-full"
          />

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 0.85, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 font-mono text-xs font-semibold tracking-[0.28em] text-[#D1A450] uppercase"
          >
            APIAO BOOST
          </motion.p>

          <button
            type="button"
            onClick={dismiss}
            className="absolute bottom-6 right-6 z-10 inline-flex min-h-[38px] items-center rounded-full border border-white/[0.12] bg-[#11151E]/85 px-4 py-1.5 text-xs font-medium text-[#9CA6BA] hover:border-[#D1A450]/45 hover:text-[#F4F2EC] transition-colors cursor-pointer backdrop-blur-md"
          >
            Lewati
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ApiaoIntroReveal;
