"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Compass, Sparkles, Waves } from "lucide-react";
import { finishIntro, useIntroDone } from "@/components/hooks/useIntroDone";
import SplitName from "@/components/SplitName";
import { waitForLoad } from "@/lib/loader.mjs";

const SEEN_KEY = "intro-seen";
const SHARED_MORPH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function IntroOverlay() {
  const reduceMotion = useReducedMotion();
  const isVisible = !useIntroDone();

  useEffect(() => {
    if (!isVisible) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      // Storage can be blocked; then the intro simply plays.
    }
    // Plays once per browser session, and lasts as long as the page needs to load.
    let cancelled = false;
    const loaded = new Promise((resolve) => {
      if (document.readyState === "complete") resolve(null);
      else window.addEventListener("load", resolve, { once: true });
    });
    const ready = Promise.all([document.fonts.ready, loaded]);
    const wait = seen ? Promise.resolve() : reduceMotion ? waitForLoad(ready, 300, 600) : waitForLoad(ready);
    wait.then(() => {
      if (!cancelled) finishIntro();
    });

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      cancelled = true;
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
    };
  }, [isVisible, reduceMotion]);

  return (
    <AnimatePresence mode="wait">
      {isVisible ? (
        <motion.div
          className="intro-overlay"
          data-lenis-prevent
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: reduceMotion ? 0.2 : 0.72,
              ease: SHARED_MORPH_EASE,
            },
          }}
          role="dialog"
          aria-label="Portfolio intro animation"
        >
          <div className="intro-grid" aria-hidden="true" />
          <div className="intro-aurora intro-aurora-a" aria-hidden="true" />
          <div className="intro-aurora intro-aurora-b" aria-hidden="true" />
          <div className="intro-scanline" aria-hidden="true" />

          <motion.div
            className="intro-content"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.985 }}
            transition={{ duration: reduceMotion ? 0.25 : 0.72, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="intro-ring" aria-hidden="true">
              <div className="intro-ring-inner" />
            </div>
            <motion.p
              className="intro-kicker"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0.2 : 0.5, delay: reduceMotion ? 0 : 0.08 }}
            >
              Jaswanth portfolio
            </motion.p>

            <motion.p
              className="intro-pretitle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0.2 : 0.45, delay: reduceMotion ? 0 : 0.15 }}
            >
              I build AI and full-stack products from Visakhapatnam.
            </motion.p>

            <motion.div
              layoutId="vivre-signal-dial"
              className="intro-vivre-dial relative mx-auto mt-1 flex h-[108px] w-[108px] items-center justify-center"
              style={{ willChange: "transform, opacity" }}
              initial={{ opacity: 0, scale: 0.78, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{
                duration: reduceMotion ? 0.2 : 0.6,
                delay: reduceMotion ? 0 : 0.16,
                ease: SHARED_MORPH_EASE,
                layout: {
                  duration: reduceMotion ? 0.12 : 0.6,
                  ease: SHARED_MORPH_EASE,
                },
              }}
            >
              <div className="compass-ring-anim absolute inset-0 rounded-full border border-dashed border-[#3f769d]/45" />
              <div className="absolute inset-[10px] rounded-full border border-[#21405b]/25" />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#21405b]/20 bg-white/72">
                <div className="compass-dial-rotor" aria-hidden="true">
                  <div className="absolute inset-0 text-[8px] font-semibold text-[#21405b]/75">
                    <span className="absolute left-1/2 top-1 -translate-x-1/2">N</span>
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2">S</span>
                    <span className="absolute left-1 top-1/2 -translate-y-1/2">W</span>
                    <span className="absolute right-1 top-1/2 -translate-y-1/2">E</span>
                  </div>
                  <div className="intro-needle h-9 w-[2px] rounded-full bg-gradient-to-b from-[#12263a] via-[#3f769d] to-[#c39a4a]" />
                </div>
              </div>
            </motion.div>

            <motion.h1
              layoutId="portfolio-name"
              className="intro-title morph-name-shared"
              style={{ willChange: "transform, opacity" }}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12, transition: { duration: 0.35 } }}
              transition={{
                duration: reduceMotion ? 0.2 : 0.6,
                delay: reduceMotion ? 0 : 0.24,
              }}
            >
              <SplitName text="Jaswanth" effect="letter-rise" />
            </motion.h1>

            <motion.p
              className="intro-subtitle"
              style={{ willChange: "transform, opacity" }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{
                duration: reduceMotion ? 0.2 : 0.5,
                delay: reduceMotion ? 0 : 0.34,
              }}
            >
              AI Systems | Full-Stack Product Engineering
            </motion.p>

            <motion.p
              className="intro-welcome"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: reduceMotion ? 0.2 : 0.45, delay: reduceMotion ? 0 : 0.43 }}
            >
              Scroll for projects. Resume is on the next page.
            </motion.p>

            <motion.div
              className="intro-progress-track"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0.2 : 0.45, delay: reduceMotion ? 0 : 0.4 }}
              aria-hidden="true"
            >
              <motion.span
                className="intro-progress-fill"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: reduceMotion ? 0.35 : 1.3,
                  ease: reduceMotion ? "easeOut" : [0.65, 0, 0.35, 1],
                  delay: reduceMotion ? 0 : 0.42,
                }}
              />
            </motion.div>

            <motion.div
              className="intro-badges"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: reduceMotion ? 0.2 : 0.45, delay: reduceMotion ? 0 : 0.5 }}
            >
              <span className="intro-badge">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Visakhapatnam
              </span>
              <span className="intro-badge">
                <Waves className="h-3.5 w-3.5" aria-hidden="true" />
                SIH 2025 finalist
              </span>
              <motion.span
                className="intro-badge"
                style={{ willChange: "transform, opacity" }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={{
                  duration: reduceMotion ? 0.2 : 0.45,
                  delay: reduceMotion ? 0 : 0.43,
                }}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Startup Opportunity: Horizon AI
              </motion.span>
            </motion.div>
          </motion.div>

          <motion.button
            type="button"
            className="intro-skip"
            onClick={finishIntro}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, delay: reduceMotion ? 0 : 0.45 }}
          >
            Enter Portfolio
          </motion.button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}