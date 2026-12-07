import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  JetBrains_Mono,
  Bricolage_Grotesque,
  Plus_Jakarta_Sans,
  Press_Start_2P,
  Pixelify_Sans,
  Silkscreen,
  VT323,
  Syne,
  Fraunces,
} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-display-typing",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const pressStart2P = Press_Start_2P({
  variable: "--font-press-start",
  subsets: ["latin"],
  weight: "400",
});

const pixelifySans = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
});

const syne = Syne({
  variable: "--font-tv-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-tv-serif",
  subsets: ["latin"],
  weight: ["700", "900"],
});

export const metadata: Metadata = {
  title: "Bhavya Pandey | Full Stack Developer",
  description:
    "Portfolio of Bhavya Pandey. Full-stack web apps and AI tools built with React, Next.js, TypeScript, and Python.",
  keywords: [
    "Bhavya Pandey",
    "Full Stack Developer",
    "React",
    "Next.js",
    "TypeScript",
    "Gemini API",
    "Portfolio",
  ],
  authors: [{ name: "Bhavya Pandey" }],
  openGraph: {
    title: "Bhavya Pandey | Full Stack Developer",
    description:
      "Full-stack web apps and AI tools built with React, Next.js, TypeScript, and Python.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${jetbrainsMono.variable} ${bricolage.variable} ${plusJakarta.variable} ${pressStart2P.variable} ${pixelifySans.variable} ${silkscreen.variable} ${vt323.variable} ${syne.variable} ${fraunces.variable} dark scroll-smooth`}
    >
      <body className="bg-[#0a0a0a] text-[#f4f4f5] min-h-screen antialiased selection:bg-[#f2a33a] selection:text-black">
        {children}
      </body>
    </html>
  );
}
