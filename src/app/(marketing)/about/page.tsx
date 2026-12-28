import Image from "next/image";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CTASection } from "@/sections/cta";
import { PageTop } from "@/sections/site/ui";

export const metadata = {
  title: "About | StudyPal",
  description: "Why StudyPal exists, who it is for, and what we believe about learning in Ghana.",
};

const BELIEFS = [
  ["A wrong answer is information.", "It tells you exactly where to look next. So we never leave you with only a cross."],
  ["Home is a good place to start.", "A lagoon food web teaches as well as a Canadian lake, and you may have seen the crab."],
  ["The student does the work.", "AI can explain, mark and encourage. It shouldn't hold the pen."],
  ["Nobody passes alone.", "Behind most good results stand a parent who asked and a teacher who noticed. We built for them too."],
];

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main>
        <PageTop title="Every student deserves someone who notices.">
          <p>Someone who sees that it&apos;s always the same kind of question you lose marks on. That&apos;s the job we gave StudyPal.</p>
        </PageTop>
        <section className="band">
          <div className="wrap grid items-center gap-14 lg:grid-cols-2">
            <div className="lead space-y-5">
              <h2 className="title rise">Good help has always depended on luck.</h2>
              <p>On whether your class has thirty students or seventy. On whether there&apos;s money for extra classes. On whether somebody at home remembers how to factorise.</p>
              <p>StudyPal is our attempt to take the luck out. It gives a student patient explanations and honest marking on any evening of the week, and it lets parents and teachers see enough to step in at the right moment.</p>
            </div>
            <figure className="rise">
              <Image src="/site/lagoon-web.webp" alt="A food web in a Ghanaian lagoon, from algae and mangrove leaves up to herons and people" width={1100} height={660} sizes="(min-width: 1024px) 600px, 100vw" className="w-full rounded-3xl" />
              <figcaption className="mt-3 text-muted-foreground">From our Basic 9 Science lesson “Ecosystems: everyone needs someone”.</figcaption>
            </figure>
          </div>
        </section>
        <section className="band bg-[#0b1120] text-white">
          <div className="wrap">
            <h2 className="title rise">What we believe</h2>
            <ul className="mt-12 grid gap-x-16 md:grid-cols-2">
              {BELIEFS.map(([t, d]) => (
                <li key={t} className="rise border-t border-slate-600 py-9">
                  <h3 className="font-display text-2xl font-semibold sm:text-3xl">{t}</h3>
                  <p className="lead mt-3 text-slate-300">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
