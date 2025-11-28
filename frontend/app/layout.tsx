import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PromptSage - AI Prompt Quality Analysis",
  description: "Analyze and improve your AI prompts with intelligent scoring and suggestions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="flex flex-col min-h-screen">
          {children}
          <Footer />
        </div>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

