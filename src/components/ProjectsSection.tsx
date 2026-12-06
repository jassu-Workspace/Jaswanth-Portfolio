"use client";
import { useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import SectionAmbient from "@/components/SectionAmbient";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Bot, BrainCircuit, Gauge, Layers3, Rocket, ShieldCheck, Trophy } from "lucide-react";
import ZeroTrustShowcase from "@/components/ZeroTrustShowcase";

gsap.registerPlugin(ScrollTrigger);

type Project = {
  title: string;
  description: string;
  stack: string[];
  metrics: string;
  link?: string;
  repo?: string;
  highlights?: string[];
};

type Lane = {
  title: string;
  marker: string;
  chipClass: string;
  projects: Project[];
};

const lanes: Lane[] = [
  {
    "title": "Systems and Performance",
    "marker": "Lane 01",
    "chipClass": "!border-[#2d5e8333] !text-[#2d5e83]",
    "projects": [
      {
        "title": "Files: a Windows file explorer",
        "description": "A small file explorer written in Rust. It looks like Finder, works like Explorer, and shows its own animated copy, move and delete panels. Runs fully offline.",
        "stack": [
          "Rust",
          "Windows"
        ],
        "metrics": "One 0.9 MB exe • opens in about 130 ms • under 60 MB memory",
        "repo": "https://github.com/jassu-Workspace/File-explorer-Rust"
      },
      {
        "title": "LightOCR WeightSpace",
        "description": "Quantized snapshots of the LightOnOCR-3 0.8B model for CPU-only, low-memory OCR.",
        "stack": [
          "GGUF",
          "Quantization",
          "Python"
        ],
        "metrics": "Model files cut from 970 MB to 456 MB (53% smaller)",
        "repo": "https://github.com/jassu-Workspace/LightOCR-WeightSpace"
      },
      {
        "title": "RAG QB Answerer",
        "description": "Reads reference documents and a question bank, then writes answers sized to the marks, with diagrams and Word export.",
        "stack": [
          "Java 21",
          "RAG",
          "Docker"
        ],
        "metrics": "Backend written in plain Java with no external JARs",
        "repo": "https://github.com/jassu-Workspace/RAG-QB-answerer"
      },
      {
        "title": "Komute-Local",
        "description": "Offline driver verification: reads the licence barcode, matches the selfie to the licence photo and reads the number plate. Nothing leaves the machine.",
        "stack": [
          "Python",
          "FastAPI",
          "OpenCV",
          "YuNet"
        ],
        "metrics": "CPU only • prototype, not yet production ready",
        "repo": "https://github.com/jassu-Workspace/Komute-Local"
      }
    ]
  },
  {
    "title": "AI Products and Education",
    "marker": "Lane 02",
    "chipClass": "!border-[#d0675233] !text-[#d06752]",
    "projects": [
      {
        "title": "Vaani Tutor",
        "description": "A voice-first tutor for Class 9 and 10 students who think in Telugu. The student speaks a doubt, hears a short lesson and answers a question out loud.",
        "stack": [
          "FastAPI",
          "React 19",
          "TypeScript",
          "Capacitor"
        ],
        "metrics": "Entry for the Scaler x Wispr Flow voice hackathon",
        "link": "https://vaani-tutor.vercel.app",
        "repo": "https://github.com/jassu-Workspace/bolo-tutor"
      },
      {
        "title": "EduAnswer AI",
        "description": "Writes mark-sized exam answer keys and rubrics with a multi-agent pipeline and hybrid retrieval.",
        "stack": [
          "Python",
          "FastAPI",
          "Celery",
          "Redis",
          "pgvector",
          "React 19"
        ],
        "metrics": "Keyword and meaning search with a claim-checking agent"
      },
      {
        "title": "Horizon AI v2",
        "description": "Career navigator with role-aware dashboards, learning paths built from a PDF resume, and an AI tutor.",
        "stack": [
          "React 18",
          "TypeScript",
          "Supabase",
          "FAISS"
        ],
        "metrics": "10-week adaptive roadmaps",
        "link": "https://horizon-ai-v2.vercel.app/"
      },
      {
        "title": "Horizon AI v1",
        "description": "OCR verification, learner profiling and biometric checks for scholarship readiness.",
        "stack": [
          "React",
          "Node.js",
          "Supabase",
          "PaddleOCR",
          "YuNet"
        ],
        "metrics": "Smart India Hackathon 2025 finalist"
      },
      {
        "title": "DMflow (Insta-Automation)",
        "description": "Instagram automation: comment-to-message rules, story replies, AI auto-replies, contacts and analytics.",
        "stack": [
          "Next.js 15",
          "TypeScript",
          "Supabase",
          "Groq"
        ],
        "metrics": "Rule builder with live phone preview",
        "repo": "https://github.com/jassu-Workspace/Insta-Automation"
      },
      {
        "title": "Synapse Coder",
        "description": "A coding workspace for students that runs, debugs, explains and reviews code with Gemini.",
        "stack": [
          "React 19",
          "TypeScript",
          "Gemini"
        ],
        "metrics": "Six AI tools in one editor",
        "repo": "https://github.com/jassu-Workspace/SynapseCoder-AI"
      }
    ]
  },
  {
    "title": "Verification, Health and Travel",
    "marker": "Lane 03",
    "chipClass": "!border-[#ac7b2f33] !text-[#ac7b2f]",
    "projects": [
      {
        "title": "AuthentiTrace",
        "description": "Scores whether an image, video or audio file looks authentic and records each verdict in a hash-chained ledger.",
        "stack": [
          "FastAPI",
          "SQLite",
          "Next.js",
          "TypeScript"
        ],
        "metrics": "Rule-based prototype with a tamper-evident log",
        "link": "https://authenti-trace.vercel.app",
        "repo": "https://github.com/jassu-Workspace/AuthentiTrace"
      },
      {
        "title": "Komute DL Verification",
        "description": "Driving licence verification co-developed with Prasanth Badda during my work at Indus Network LLC.",
        "stack": [
          "Python",
          "Node.js",
          "React",
          "Face matching"
        ],
        "metrics": "Used by Komute.org",
        "link": "https://komute.org/"
      },
      {
        "title": "Offline Zero-Shot ID Extraction",
        "description": "Air-gapped pipeline that reads identity cards with local models and confidence scores.",
        "stack": [
          "Node.js",
          "Redis",
          "BullMQ",
          "OpenCV",
          "Ollama"
        ],
        "metrics": "Queue-based and works offline"
      },
      {
        "title": "Physiq-AI",
        "description": "Fitness and nutrition app with workout logs, food tracking, daily check-ins and a coach chat.",
        "stack": [
          "React 19",
          "TypeScript",
          "Supabase",
          "Gemini"
        ],
        "metrics": "Row-level security on user data",
        "link": "https://physiq-ai.vercel.app/",
        "repo": "https://github.com/jassu-Workspace/Physiq-AI"
      },
      {
        "title": "TripScraper.ai",
        "description": "Plans trips day by day within a budget, with charts and PDF export. Travel data is simulated.",
        "stack": [
          "React 19",
          "Supabase",
          "Gemini",
          "Recharts"
        ],
        "metrics": "Budget-aware itineraries",
        "repo": "https://github.com/jassu-Workspace/TripScraper-AI"
      }
    ]
  }
];

// Checked on GitHub, 4 December 2026. Open pull requests are never called merged.
const contributions = [
  {
    "name": "PhoneBox",
    "stars": "11k stars",
    "status": "4 changes merged",
    "text": "A Glass look, better synced lyrics, a choice of PC audio output and local quota reset times. The maintainer finished two of them with my commits.",
    "href": "https://github.com/ersinkoc/phonebox/pulls?q=author%3Ajassu-Workspace"
  },
  {
    "name": "Recordly",
    "stars": "37k stars",
    "status": "3 pull requests in review",
    "text": "Discard and record again, an export shortcut, and backgrounds matched to the video frame, with unit tests.",
    "href": "https://github.com/webadderallorg/Recordly/pulls?q=author%3Ajassu-Workspace"
  },
  {
    "name": "redis-py",
    "stars": "13k stars",
    "status": "1 pull request in review",
    "text": "Stopping the pub/sub worker thread no longer waits out a long sleep time.",
    "href": "https://github.com/redis/redis-py/pull/4718"
  },
  {
    "name": "AI-Video-Factory",
    "stars": "",
    "status": "1 pull request in review",
    "text": "Shows a helpful hint when the browser for thumbnail previews is missing.",
    "href": "https://github.com/ersinkoc/AI-Video-Factory/pull/10"
  }
];

const highlights = [
  {
    icon: Gauge,
    title: "Performance-Oriented",
    detail: "Lighthouse-aware implementation with practical rendering and payload decisions.",
  },
  {
    icon: Bot,
    title: "AI With Purpose",
    detail: "Automation and intelligence are integrated only where they directly improve outcomes.",
  },
  {
    icon: ShieldCheck,
    title: "Trust by Design",
    detail: "Verification flows and role boundaries are treated as product features, not afterthoughts.",
  },
  {
    icon: BrainCircuit,
    title: "Future-Looking",
    detail: "Current team focus includes neuromorphic systems and edge-intelligence experimentation.",
  },
];

const bootcampAchievement = {
  heading: "AICTE IDE Bootcamp - Certificate of Appreciation",
  summary:
    "Participated in AICTE IDE Bootcamp (Edition 3, Phase 1) at Puttaparthi, Ananthapur, where 72 teams from 10+ states competed. Our team was recognized for one of the best innovative ideas and awarded a Certificate of Appreciation for excellence in idea pitching.",
  keyHighlights: [
    "Recognition among top-performing teams across multiple states",
    "High-impact idea presentation with strong problem-solution alignment",
    "Hands-on exposure to design thinking, innovation, and startup development",
    "Collaboration and competition with diverse teams, including aspiring entrepreneurs",
  ],
  outcomes: [
    "Received the opportunity to develop the idea into a startup initiative",
    "Mentored by Mr. Srikanth Kumar on startup strategy and product direction",
    "Currently building a startup path around the Horizon AI project as a scalable product",
  ],
  learning: [
    "Idea validation and problem identification",
    "Business model development",
    "Effective pitching and communication",
    "Real-world startup ecosystem dynamics",
  ],
};

export default function ProjectsSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.1 });

  useEffect(() => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".project-card").forEach((card, index) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power2.out",
            delay: (index % 2) * 0.06,
            scrollTrigger: {
              trigger: card,
              start: "top 90%",
              once: true,
            },
            clearProps: "transform",
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".project-lane").forEach((lane) => {
        gsap.fromTo(
          lane,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: "power2.out",
            scrollTrigger: {
              trigger: lane,
              start: "top 90%",
              once: true,
            },
            clearProps: "transform",
          }
        );
      });
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <section id="projects" ref={ref} className="site-section overflow-hidden">
      <SectionAmbient />

      <div className="content-wrap relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mb-14"
        >
          <p className="section-kicker">Selected Missions</p>
          <h2 className="section-title">
            Project command center with <span className="text-[#ac7b2f]">real-world execution</span>
          </h2>
          <p className="section-copy max-w-[67ch]">
            A flagship agent, open source work and projects across systems, AI products and verification.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-10"
        >
          {/* Flagship Project Showcase */}
          <ZeroTrustShowcase />

          <article className="project-card map-card map-card-hover p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[72ch]">
                <p className="section-kicker !text-[0.64rem]">Achievement Spotlight</p>
                <h3 className="mt-3 text-[clamp(1.45rem,4vw,2.25rem)] leading-tight text-[#12263a]">
                  {bootcampAchievement.heading}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-[#21405b]/84">{bootcampAchievement.summary}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="chip !border-[#2d5e8333] !text-[#2d5e83]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Bootcamp Awardee
                </span>
                <span className="chip !border-[#d0675233] !text-[#d06752]">
                  <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                  Startup Opportunity
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#21405b]/14 bg-white/55 p-5">
                <p className="section-kicker !text-[0.62rem]">Key Highlights</p>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#21405b]/84">
                  {bootcampAchievement.keyHighlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#21405b]/14 bg-white/55 p-5">
                <p className="section-kicker !text-[0.62rem]">Outcome and Next Steps</p>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#21405b]/84">
                  {bootcampAchievement.outcomes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#21405b]/14 bg-white/55 p-5">
                <p className="section-kicker !text-[0.62rem]">Learning Experience</p>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#21405b]/84">
                  {bootcampAchievement.learning.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-[#ac7b2f33] bg-[#ac7b2f]/[0.08] p-4 text-sm leading-relaxed text-[#12263a]">
              <p className="font-semibold">Startup Track Update</p>
              <p className="mt-1">
                This bootcamp marked a major shift from idea to venture: the Horizon AI concept is now being shaped as a
                real-world startup initiative with guided mentorship and product scaling direction.
              </p>
            </div>
          </article>

          <article className="project-lane space-y-4">
            <div>
              <p className="section-kicker !text-[0.64rem]">Shared Waters</p>
              <h3 className="mt-2 text-[clamp(1.5rem,3.5vw,2.25rem)] text-[#12263a]">Open Source Contributions</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {contributions.map((item) => (
                <a key={item.name} href={item.href} target="_blank" rel="noopener noreferrer" className="project-card map-card map-card-hover block p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-[1.35rem] text-[#12263a]">{item.name}</h4>
                    <span className="chip">{item.status}</span>
                  </div>
                  {item.stars && <p className="mt-1 text-xs text-[#21405b]/70">{item.stars}</p>}
                  <p className="mt-3 text-sm leading-relaxed text-[#21405b]/82">{item.text}</p>
                </a>
              ))}
            </div>
          </article>

          {lanes.map((lane) => (
            <article key={lane.title} className="project-lane space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="section-kicker !text-[0.64rem]">{lane.marker}</p>
                  <h3 className="mt-2 text-[clamp(1.5rem,3.5vw,2.25rem)] text-[#12263a]">{lane.title}</h3>
                </div>
                <span className={`chip ${lane.chipClass}`}>
                  <Layers3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Water Build
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {lane.projects.map((project) => (
                  <div key={project.title} className="project-card map-card map-card-hover p-6">
                    <h4 className="text-[1.45rem] leading-tight text-[#12263a]">{project.title}</h4>
                    <p className="mt-3 text-sm leading-relaxed text-[#21405b]/82">{project.description}</p>

                    <div className="mt-4 rounded-2xl border border-[#21405b]/14 bg-white/45 px-4 py-3 text-sm text-[#21405b]/86">
                      {project.metrics}
                    </div>

                    {project.highlights && project.highlights.length > 0 ? (
                      <ul className="mt-3.5 space-y-1.5 border-t border-[#21405b]/10 pt-3 text-xs leading-relaxed text-[#21405b]/82 list-disc pl-4">
                        {project.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    ) : null}

                    {project.repo ? (
                      <a href={project.repo} target="_blank" rel="noopener noreferrer" className="legend-link mr-5 mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#2d5e83]">
                        View Code
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : null}

                    {project.link ? (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="legend-link mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#2d5e83]"
                      >
                        View Live
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : null}

                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.stack.map((item) => (
                        <span key={item} className="chip">{item}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {highlights.map((highlight) => (
              <article key={highlight.title} className="project-card map-card map-card-hover p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#21405b]/18 bg-white/60 text-[#2d5e83]">
                    <highlight.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h4 className="text-xl text-[#12263a]">{highlight.title}</h4>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#21405b]/82">{highlight.detail}</p>
              </article>
            ))}
          </div>

        </motion.div>
      </div>
    </section>
  );
}

