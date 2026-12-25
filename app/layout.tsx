import type { Metadata } from "next";
import {
  Newsreader,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Gujarati,
  Noto_Serif_Gurmukhi,
  Noto_Serif_Kannada,
  Noto_Serif_Malayalam,
  Noto_Serif_Oriya,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
  Source_Sans_3,
} from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
  axes: ["opsz"],
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-source-sans",
  display: "swap",
});

const deva = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-deva",
  display: "swap",
  preload: false,
});
const gujr = Noto_Serif_Gujarati({
  subsets: ["gujarati"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-gujr",
  display: "swap",
  preload: false,
});
const beng = Noto_Serif_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-beng",
  display: "swap",
  preload: false,
});
const guru = Noto_Serif_Gurmukhi({
  subsets: ["gurmukhi"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-guru",
  display: "swap",
  preload: false,
});
const orya = Noto_Serif_Oriya({
  subsets: ["oriya"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-orya",
  display: "swap",
  preload: false,
});
const taml = Noto_Serif_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-taml",
  display: "swap",
  preload: false,
});
const telu = Noto_Serif_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-telu",
  display: "swap",
  preload: false,
});
const knda = Noto_Serif_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-knda",
  display: "swap",
  preload: false,
});
const mlym = Noto_Serif_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-mlym",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Aangan — keep your grandparents' stories, in their own voice",
  description: "Talk to your grandparents in any language today, and keep their stories in their real voice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${newsreader.variable} ${sourceSans.variable} ${deva.variable} ${gujr.variable} ${beng.variable} ${guru.variable} ${orya.variable} ${taml.variable} ${telu.variable} ${knda.variable} ${mlym.variable} wash-grain min-h-screen bg-wash text-ink`}
      >
        {children}
      </body>
    </html>
  );
}
