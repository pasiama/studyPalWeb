import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { ContactForm } from "@/sections/contact-page/form";
import { Faq, PageTop } from "@/sections/site/ui";

export const metadata = {
  title: "Contact | StudyPal",
  description: "Reach StudyPal by WhatsApp, email or the contact form. We help students, parents, teachers and schools across Ghana.",
};

const FAQ: [string, string][] = [
  ["How do I bring my school on board?", "Send us a message with the form and choose the role that fits you. We'll take you through it."],
  ["Can a teacher join without the school?", "Yes. Sign up as a teacher, create a classroom and invite your students."],
  ["How do I link my child's account?", "Your child finds an invite code in their StudyPal profile. Enter it in your parent account and you're connected."],
];

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main>
        <PageTop title="Ask us anything. Even number 7.">
          <p>Questions, ideas, a school that wants to join: we&apos;d like to hear it.</p>
          <p className="mt-8 flex flex-wrap gap-3">
            <a href="https://wa.me/233278256127" className="btn btn-ink">Chat on WhatsApp</a>
            <a href="mailto:studypalgh@gmail.com" className="btn btn-line">studypalgh@gmail.com</a>
          </p>
        </PageTop>
        <div className="band"><ContactForm /></div>
        <Faq title="Often asked" items={FAQ} />
      </main>
      <Footer />
    </>
  );
}
