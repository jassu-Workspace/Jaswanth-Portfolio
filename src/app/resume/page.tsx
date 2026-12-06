"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import resume from "./resume.json";

type Entry = { name: string; note?: string; date?: string; href?: string; points: string[] };

const button = "rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-[10px]">
      <h2 className="![font-family:var(--font-resume-serif),Georgia,serif] flex items-center gap-3 text-[11.5pt] font-semibold tracking-normal text-[#1f4e79] after:h-px after:flex-1 after:bg-[#d5dde6]">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Item({ name, note, date, href, points }: Entry) {
  return (
    <div className="mt-[6px] break-inside-avoid">
      <div className="flex items-baseline justify-between gap-4">
        <p>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-[10.8pt] font-semibold text-[#14202e]">
              {name}
            </a>
          ) : (
            <span className="text-[10.8pt] font-semibold text-[#14202e]">{name}</span>
          )}
          {note && <span className="ml-2 text-[9.4pt] text-[#5b6876]">{note.charAt(0).toUpperCase() + note.slice(1)}</span>}
        </p>
        {date && <p className="whitespace-nowrap text-[9.4pt] text-[#5b6876]">{date}</p>}
      </div>
      {points.length > 0 && (
        <ul className="mt-[3px] ml-[13px] list-['•'] space-y-[1.5px] marker:text-[#8aa0b8]">
          {points.map((point) => (
            <li key={point} className="pl-[6px]">
              {point}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ResumePage() {
  const [copied, setCopied] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Copies the text on screen, so the copy can never differ from the page.
  const copyText = () => {
    navigator.clipboard.writeText(sheetRef.current?.innerText ?? "").then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-200 px-2 py-6 print:bg-white print:p-0">
      <style>{"@page { size: A4; margin: 11mm 15mm; } @media print { html, body { background: #fff !important; } }"}</style>

      <div className="mx-auto mb-3 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/" className={button}>
          ← Portfolio
        </Link>
        <div className="flex flex-wrap gap-2">
          <button onClick={copyText} className={button}>
            {copied ? "Copied" : "Copy text"}
          </button>
          <a href="/resume.pdf" download="Jaswanth_Dangeti_Resume.pdf" className={button}>
            PDF
          </a>
          <a href="/resume.docx" download="Jaswanth_Dangeti_Resume.docx" className={button}>
            Word
          </a>
          <button onClick={() => window.print()} className={button}>
            Print
          </button>
        </div>
      </div>

      <div
        ref={sheetRef}
        className="mx-auto w-full max-w-[210mm] bg-white p-[11mm_15mm] [font-family:var(--font-resume-sans),Calibri,sans-serif] text-[10pt] leading-[1.34] text-[#2b3643] shadow-lg print:max-w-none print:p-0 print:shadow-none"
      >
        <header className="border-b-[1.5px] border-[#1f4e79] pb-[10px]">
          <h1 className="![font-family:var(--font-resume-serif),Georgia,serif] text-[26pt] font-semibold leading-none tracking-[-0.01em] text-[#14202e]">{resume.name}</h1>
          <p className="mt-[6px] text-[12pt] text-[#1f4e79]">{resume.headline}</p>
          <p className="mt-[6px] flex flex-wrap gap-x-3 gap-y-[1px] text-[9.3pt] text-[#5b6876]">
            {resume.contact.map((item) =>
              item.href ? (
                <a key={item.text} href={item.href}>
                  {item.text}
                </a>
              ) : (
                <span key={item.text}>{item.text}</span>
              ),
            )}
          </p>
        </header>

        <p className="mt-[10px]">{resume.intro}</p>

        {resume.sections.map((section) => (
          <Section key={section.title} title={section.title}>
            {(section.entries as Entry[]).map((entry) => (
              <Item key={entry.name} {...entry} />
            ))}
          </Section>
        ))}

        <Section title="Skills">
          <div className="mt-[6px] grid grid-cols-[max-content_1fr] gap-x-4 gap-y-[2px]">
            {resume.skills.map(([label, list]) => (
              <div key={label} className="contents">
                <p className="font-semibold text-[#14202e]">{label}</p>
                <p>{list}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Education">
          <Item {...resume.education} points={[]} />
        </Section>

        <Section title="Awards and certificates">
          <ul className="mt-[6px] ml-[13px] list-['•'] space-y-[1.5px] marker:text-[#8aa0b8]">
            {resume.awards.map((award) => (
              <li key={award} className="pl-[6px]">{award}</li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
