import type { Metadata } from "next";
import { Inter, Reenie_Beanie, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import "../globals.css";
import "./site.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
});

/** The red pen in the marking example. */
const pen = Reenie_Beanie({ subsets: ["latin"], weight: "400", variable: "--font-pen", preload: false });

export const metadata: Metadata = {
  title: "StudyPal | Lessons, practice and marking for BECE and WASSCE",
  description:
    "One place to learn the topic, practise the questions, get your essays marked and see what to fix next. Made in Ghana for BECE and WASSCE.",
  keywords: [
    "BECE",
    "WASSCE",
    "Ghana Education",
    "AI Tutor",
    "StudyPal",
    "JHS",
    "SHS",
    "Exam Preparation",
  ],
  openGraph: {
    title: "StudyPal: walk into the exam hall knowing the answers",
    description:
      "Lessons, practice, marking and progress in one place, for students in Ghana and the people behind them.",
    url: "https://study-pal-web.vercel.app",
    siteName: "StudyPal",
    locale: "en_GH",
    type: "website",
  },
};

import { ThemeProvider } from "@/components/theme-provider";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`scroll-smooth ${inter.variable} ${spaceGrotesk.variable} ${pen.variable}`} suppressHydrationWarning>
      <body
        className="antialiased bg-background text-foreground"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Analytics />
        </ThemeProvider>

        {/* Microsoft Clarity – heatmaps & session recordings */}
        {CLARITY_ID && (
          <Script
            id="microsoft-clarity"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "${CLARITY_ID}");
              `,
            }}
          />
        )}

        {/* Google Analytics 4 */}
        {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
      </body>
    </html>
  );
}
