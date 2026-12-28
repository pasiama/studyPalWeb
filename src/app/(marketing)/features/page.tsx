import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CTASection } from "@/sections/cta";
import { PageTop } from "@/sections/site/ui";

export const metadata = {
  title: "Features | StudyPal",
  description: "Everything students, parents and teachers can do on StudyPal: lessons, practice, marking, progress, reports, classrooms and quizzes.",
};

const GROUPS: { id: string; name: string; title: string; items: [string, string][] }[] = [
  {
    id: "students", name: "Students", title: "From “I don't get it” to “ask me another”.",
    items: [
      ["Lessons that follow your syllabus", "Over 900 for Basic 7 to 9, in seven subjects, with pictures, worked examples and questions."],
      ["Practice that feels like the paper", "Objective questions, theory and essays. Maths working and diagrams can be drawn on screen."],
      ["Explanations on demand", "Stuck on a question? Ask for the reasoning, then ask again if it still isn't clear."],
      ["Essay marking", "Marks for content, organisation and expression, with advice you can use in the next one."],
      ["Progress by topic", "See what's solid, what's shaky and what to do tonight."],
      ["Classrooms and discussions", "Join your teacher's class, take its quizzes and talk through the hard ones together."],
    ],
  },
  {
    id: "parents", name: "Parents", title: "The report card, without the three-month wait.",
    items: [
      ["Results as they happen", "Open any test your child has finished and see how it went, question by question."],
      ["A report every Sunday", "Short, in plain words, with something practical to try at home."],
      ["Every child in one place", "Link more than one child and switch between them."],
      ["A line to the teacher", "Message your child's teacher from the same place you read the results."],
    ],
  },
  {
    id: "teachers", name: "Teachers", title: "Less marking. More teaching.",
    items: [
      ["Quizzes in minutes", "Pick from the question bank, use past papers, write your own or let AI draft some for you to check."],
      ["Marking that keeps up", "Answers are marked as they come in, and you can review the written ones."],
      ["Class analytics", "Find the topic the whole class missed and the student who has gone quiet."],
      ["Syllabus and lesson notes", "The Basic 7 to 9 syllabus beside ready lessons, each with a teaching guide."],
      ["Classrooms", "Announcements, materials, discussions and messages, kept out of your personal chats."],
      ["Marketplace", "Share what you've made with other teachers, and find what they've shared."],
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <Navbar />
      <main>
        <PageTop title="Everything between the first lesson and the last paper.">
          <p>StudyPal is one place with three doors. Go in through yours.</p>
          <p className="mt-8 flex flex-wrap gap-3">
            {GROUPS.map((g) => <a key={g.id} href={`#${g.id}`} className="btn btn-ink">{g.name}</a>)}
          </p>
        </PageTop>
        {GROUPS.map((g, i) => (
          <section key={g.id} id={g.id} className={`band scroll-mt-10 ${i === 1 ? "bg-[#0b1120] text-white" : ""}`}>
            <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.7fr] lg:gap-20">
              <div className="self-start lg:sticky lg:top-32">
                <p className="font-semibold">For {g.name.toLowerCase()}</p>
                <h2 className="title mt-3">{g.title}</h2>
              </div>
              <ul className="grid gap-x-12 sm:grid-cols-2">
                {g.items.map(([t, d]) => (
                  <li key={t} className="rise border-t border-current/25 py-8">
                    <h3 className="font-display text-2xl leading-tight font-semibold">{t}</h3>
                    <p className={`mt-3 leading-relaxed ${i === 1 ? "text-slate-300" : "text-muted-foreground"}`}>{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
