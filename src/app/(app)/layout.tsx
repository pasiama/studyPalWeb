import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "../globals.css";
import { AuthProvider } from "@/components/app/auth-provider";
import { ThemeProvider } from "@/components/theme-provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-heading" });

export const metadata: Metadata = {
  title: { default: "StudyPal", template: "%s | StudyPal" },
  robots: { index: false, follow: false },
};

/**
 * Root layout for the signed-in product. It is separate from the marketing site's so that
 * session recording and analytics scripts never load here: many of our users are children.
 */
export default function AppRootLayout({ children }: { children: React.ReactNode }) {
  // Font variables sit on <html> because Tailwind resolves the default font there.
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
