import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";

const sans = Source_Sans_3({ subsets: ["latin"], variable: "--font-resume-sans" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-resume-serif" });

export const metadata: Metadata = {
  title: "Resume | Jaswanth Dangeti",
  description: "Resume of Jaswanth Sri Sai Venkat Dangeti, full stack and AI engineer.",
};

export default function ResumeLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sans.variable} ${serif.variable}`}>{children}</div>;
}
