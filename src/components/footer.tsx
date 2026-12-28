import Link from "next/link";
import { Logo } from "@/components/app/logo";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "StudyPal", links: [["Why switch", "/#why"], ["Features", "/features"], ["Pricing", "/pricing"], ["About", "/about"]] },
  { title: "For you", links: [["Students", "/features#students"], ["Parents", "/features#parents"], ["Teachers", "/features#teachers"], ["Log in", "/login"]] },
  { title: "Talk to us", links: [["Contact", "/contact"], ["studypalgh@gmail.com", "mailto:studypalgh@gmail.com"], ["Chat on WhatsApp", "https://wa.me/233278256127"], ["WhatsApp channel", "https://whatsapp.com/channel/0029VbDI4nSFSAt2a7npUn3t"]] },
  { title: "Legal", links: [["Privacy", "/legal/privacy-policy.pdf"], ["Terms", "/legal/terms-service.pdf"], ["Cookies", "/legal/cookie-policy.pdf"]] },
];

export const Footer = () => (
  <footer className="bg-[#0b1120] text-white">
    <div className="wrap grid gap-12 py-20 lg:grid-cols-[1.2fr_2fr]">
      <div>
        <Logo />
        <p className="mt-5 max-w-xs text-slate-300">Lessons, practice, marking and progress for students in Ghana, and for the people behind them.</p>
      </div>
      <div className="grid grid-cols-2 gap-10 sm:grid-cols-[1fr_1fr_1.8fr_0.8fr]">
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h2 className="font-semibold">{c.title}</h2>
            <ul className="mt-3">
              {c.links.map(([name, href]) => (
                <li key={name}><Link href={href} className="focus inline-block rounded py-1.5 text-slate-300 [overflow-wrap:anywhere] hover:text-[#facc15]">{name}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
    <p className="wrap border-t border-slate-800 py-7 text-sm text-slate-400">© 2026 StudyPal. Made in Ghana.</p>
  </footer>
);
