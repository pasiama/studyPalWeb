import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CTASection } from "@/sections/cta";
import { Bundles } from "@/sections/site/bundles";
import { Gather } from "@/sections/site/gather";
import { Hero } from "@/sections/site/hero";
import { Lessons } from "@/sections/site/lessons";
import { Marking } from "@/sections/site/marking";
import { Roles } from "@/sections/site/roles";
import { Switch } from "@/sections/site/switch";
import { TryIt } from "@/sections/site/try-it";
import { Cta, Faq } from "@/sections/site/ui";

const FAQ: [string, string][] = [
  ["Is it only for BECE candidates?", "No. The full lessons cover Basic 7, 8 and 9, so it's best to start early. SHS students can use StudyPal to practise for WASSCE."],
  ["Do I have to give up the apps I use now?", "Keep whatever helps you. Most people find that once the lesson, the questions, the marking and the results sit together, they open the others less and less."],
  ["Will the AI just do my child's homework?", "It explains questions and marks work that a student has already written. The thinking stays with the student."],
  ["Does it follow the Ghanaian syllabus?", "Yes. Lessons for Basic 7 to 9 are organised by the strands and sub-strands your child's teacher uses, and each carries its syllabus code."],
  ["Do I need a new phone?", "No. StudyPal runs in the web browser on a phone, tablet or computer. The phone app is on its way."],
];

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Gather />
        <Switch />
        <TryIt />
        <Marking />
        <Lessons />
        <div className="band pb-0!" />
        <Roles />
        <section className="band bg-secondary">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div className="max-w-3xl">
                <h2 className="title rise">Pay for the help you use. Nothing ticks away in the background.</h2>
                <p className="lead mt-6 text-muted-foreground">
                  AI explanations and essay marking run on credits. You get some when you join, and you can top up by mobile money or card
                  when they run out. No monthly bill.
                </p>
              </div>
              <Cta href="/pricing" className="btn-line">Work out your cost</Cta>
            </div>
            <div className="mt-14"><Bundles /></div>
          </div>
        </section>
        <Faq title="Fair questions" items={FAQ} />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
