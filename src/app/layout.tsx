import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { bootstrapAdmin } from "@/lib/auth/bootstrap";
import ThemeColorSync from "@/components/theme/ThemeColorSync";
import MotionProvider from "@/components/motion/MotionProvider";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Alamak — Weekly Engineering Reports",
  description:
    "Structured weekly reports for engineering teams. Write, submit, review. AI-powered summaries.",
};

export { viewport } from "@/lib/design/viewport";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await bootstrapAdmin();
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background">
        <ThemeProvider>
          <SessionProvider>
            <MotionProvider>{children}</MotionProvider>
          </SessionProvider>
          <Toaster />
          <ThemeColorSync />
        </ThemeProvider>
      </body>
    </html>
  );
}
