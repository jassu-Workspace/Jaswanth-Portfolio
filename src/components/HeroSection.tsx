"use client";
import { useRef, Suspense, lazy } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Binoculars, FileText, Sparkles } from "lucide-react";
import SectionAmbient from "@/components/SectionAmbient";
import SplitName from "@/components/SplitName";
import { useScrollProgress } from "@/components/hooks/useScrollProgress";
import { useIntroDone } from "@/components/hooks/useIntroDone";

const HeroCanvas = lazy(() => import("./HeroCanvas"));

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      delayChildren: 0.15,
      staggerChildren: 0.09,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export default function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const heroSignalRef = useRef<HTMLDivElement>(null);
  const introComplete = useIntroDone();

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    target.style.setProperty("--hero-card-rotate-x", `${(-y / (rect.height / 2)) * 10}deg`);
    target.style.setProperty("--hero-card-rotate-y", `${(x / (rect.width / 2)) * 12}deg`);
  };

  const resetHeroSignal = () => {
    const target = heroSignalRef.current;
    if (!target) return;
    target.style.setProperty("--hero-card-rotate-x", "0deg");
    target.style.setProperty("--hero-card-rotate-y", "0deg");
  };

  useScrollProgress(sectionRef, {
    items: [
      {
        selector: ".hero-parallax-bg",
        from: { yPercent: 0, scale: 1 },
        to: { yPercent: 18, scale: 1.035 },
        scrub: true,
      },
      {
        selector: ".hero-depth-layer",
        from: { yPercent: 0 },
        to: { yPercent: -12 },
        scrub: true,
      },
      {
        selector: ".hero-signal",
        from: { xPercent: 0, rotateY: 0, rotateX: 0 },
        to: { xPercent: -6, rotateY: 5, rotateX: -3 },
        scrub: true,
      },
    ],
    start: "top top",
    end: "bottom top",
    scrub: true,
  });

  return (
    <motion.section
      id="hero"
      ref={sectionRef}
      className="site-section relative flex min-h-screen items-center overflow-hidden pt-20"
    >
      <SectionAmbient />

      <div className="hero-parallax-bg absolute inset-0 z-0 opacity-80">
        {introComplete && (
          <Suspense fallback={null}>
            <HeroCanvas />
          </Suspense>
        )}
     </div>

      <div className="hero-depth-layer absolute inset-0 z-[1] bg-gradient-to-b from-[#f6f2e7]/70 via-transparent to-[#ecdfc7]/88" />
      <div className="absolute left-1/2 top-[12%] z-[1] h-[34vw] w-[34vw] min-h-56 min-w-56 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(95,153,188,0.20),rgba(95,153,188,0.01)_62%)]" />

      <motion.div
        className="content-wrap relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate={introComplete ? "show" : "hidden"}
      >
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <motion.p
              className="section-kicker"
              style={{ willChange: "transform, opacity" }}
              variants={itemVariants}
            >
              AI Systems | Full-Stack Product Engineering
           </motion.p>
            {/* Remounts when the intro ends, which makes Framer morph the intro name into this one. */}
            <motion.h1
              key={introComplete ? "landed" : "waiting"}
              layoutId={introComplete ? "portfolio-name" : undefined}
              className="morph-name-shared text-depth-main mt-5 text-[clamp(3.2rem,10vw,7.5rem)] leading-[0.92] text-[#0e1d2b]"
              style={{ willChange: "transform, opacity" }}
              initial={{ opacity: 0, y: 18 }}
              animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] as const, delay: 0.05 }}
            >
              <SplitName text="Jaswanth" effect="letter-wave" />
           </motion.h1>

            <motion.p
              className="text-depth-soft mt-5 text-[clamp(1.3rem,3.5vw,2.2rem)] leading-tight text-[#21405b]"
              variants={itemVariants}
            >
              Designing intelligent products for unpredictable seas.
           </motion.p>

            <motion.p className="section-copy max-w-[60ch]" variants={itemVariants}>
              📍 Visakhapatnam • Electronics and Computer Engineering student, building AI systems that actually ship. Last 2 years: ID verification at Komute (Python / FastAPI, cut manual review by 42%) and on-device vision for SIH PS 26171. I obsess over latency, clean errors, and boring reliability so features hold up in the wild.
           </motion.p>

            <motion.div className="mt-8 flex flex-wrap items-center gap-3" variants={itemVariants}>
              <span className="chip">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                SIH 2025 Finalist
             </span>
              <span className="chip">AICTE IDE Bootcamp Awardee</span>
              <motion.span
                className="chip"
                style={{ willChange: "transform, opacity" }}
                initial={{ opacity: 0, y: 10 }}
                animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as const, delay: 0.25 }}
              >
                Startup Opportunity: Horizon AI
             </motion.span>
              <span className="chip">Puttaparthi | 72 Teams | 10+ States</span>
              <span className="chip">Signal Stable</span>
           </motion.div>

            <motion.div className="mt-9 flex flex-wrap gap-3" variants={itemVariants}>
              <a href="#projects" className="cta-primary">
                Explore Projects
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
             </a>
              <a
                href="/resume"
                className="cta-secondary !border-[#2d5e83]/40 !bg-[#2d5e83]/10 !text-[#2d5e83] hover:!bg-[#2d5e83]/20"
                title="View resume"
              >
                <FileText className="h-4 w-4 text-[#2d5e83]" aria-hidden="true" />
                Resume
             </a>
              <a href="#about" className="cta-secondary">
                <Binoculars className="h-4 w-4" aria-hidden="true" />
                About Me
             </a>
           </motion.div>

            <motion.div className="mt-10 flex flex-wrap gap-8" variants={itemVariants}>
              {[
                { label: "Own Repositories", value: "14" },
                { label: "Merged Open Source Changes", value: "4" },
                { label: "Years Building", value: "2" },
              ].map((stat) => (
                <div key={stat.label}>
                  <span className="stat-number">{stat.value}</span>
                  <span className="stat-label">{stat.label}</span>
               </div>
              ))}
           </motion.div>
         </div>

          <div
            ref={heroSignalRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetHeroSignal}
            className="hero-signal relative"
          >
           <motion.div variants={itemVariants}>
            <div className="map-card map-card-hover p-6 md:p-7">
              <div className="mb-5 flex items-center justify-between">
                <p className="section-kicker !text-[0.62rem]">Navigation Brief</p>
                <span className="fan-mark">Code: Sunny-13</span>
             </div>

              <h2 className="text-depth-soft text-[clamp(1.45rem,3.2vw,2.1rem)] leading-tight text-[#12263a]">
                Horizon AI. I am building it out as a startup.
             </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#21405b]/80">
                Now: education, health, and verification.
             </p>

              <div className="mt-6 space-y-3 text-sm text-[#21405b]/86">
                <div className="flex items-start justify-between gap-4 border-b border-[#21405b]/15 pb-2">
                  <span>Specialty</span>
                  <span className="font-semibold text-[#12263a]">AI + Product Interface Engineering</span>
               </div>
                <div className="flex items-start justify-between gap-4 border-b border-[#21405b]/15 pb-2">
                  <span>Current Mission</span>
                  <span className="font-semibold text-[#12263a]">Neuromorphic Explorations</span>
               </div>
                <div className="flex items-start justify-between gap-4">
                  <span>Availability</span>
                  <span className="font-semibold text-[#12263a]">Open to high-impact collaborations</span>
               </div>
             </div>
           </div>
         </motion.div>
         </div>
       </div>

        <motion.div
          className="mt-14 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={introComplete ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.72, delay: 0.5 }}
        >
          <span className="scroll-cue">
            <span className="scroll-cue-line" />
            Scroll to chart the route
            <span className="scroll-cue-line" />
         </span>
       </motion.div>
     </motion.div>
   </motion.section>
  );
}




