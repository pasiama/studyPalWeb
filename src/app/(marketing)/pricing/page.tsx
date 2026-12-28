import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CTASection } from "@/sections/cta";
import { Calculator } from "@/sections/site/calculator";
import { Faq, PageTop } from "@/sections/site/ui";

export const metadata = {
  title: "Pricing | StudyPal",
  description: "StudyPal runs on AI credits, from GH₵5. Pay for the explanations and essay marking you use, with no monthly bill.",
};

const FAQ: [string, string][] = [
  ["What uses credits?", "Only the AI: explaining a question, marking an essay, drafting a quiz or lesson note, and similar help. The price in credits is the same for everyone."],
  ["How many credits do I start with?", "Students start with 50, teachers with 100 and parents with 30."],
  ["Do I pay twice for the same explanation?", "No. Once you've unlocked the explanation for a question, it stays yours."],
  ["How do I pay?", "By mobile money or card, through Paystack."],
  ["Is there a plan for schools?", "We'd like to talk to you about it. Send us a message from the contact page."],
];

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main>
        <PageTop title="No subscription. Just credits, from GH₵5.">
          <p>You pay when you ask the AI for help, and only then. Everybody gets some credits to start with.</p>
        </PageTop>
        <Calculator />
        <Faq title="About paying" items={FAQ} />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
