import type { Metadata } from "next";
import localFont from "next/font/local";
// Not "globals.css": a server whose stale globals.css kept the old dark theme must not be able to pick it up again.
import "./dashboard.css";

// Montserrat (text) and Geologica (headings, big numbers), variable 100–900, SIL OFL (src/fonts/OFL.txt). Each is
// three Google Fonts subsets under one family name, split by unicode-range like Google serves them, so a page
// only downloads the pieces it uses (Mongolian Ө/Ү are in cyrillic-ext). Only the latin piece makes the
// metric-matched fallback font, so there is one «… Fallback» face per family.
// next/font needs literal options, hence the repetition; the ranges are Google's latin / cyrillic / cyrillic-ext.
// The family name must equal the latin const's name: next/font's CSS variable points at that name.
const montserratLatin = localFont({
  src: "../fonts/Montserrat-latin.woff2",
  weight: "100 900",
  variable: "--font-montserrat",
  declarations: [
    { prop: "font-family", value: "montserratLatin" },
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
});
const montserratCyrillic = localFont({
  src: "../fonts/Montserrat-cyrillic.woff2",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "montserratLatin" },
    { prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  ],
});
const montserratCyrillicExt = localFont({
  src: "../fonts/Montserrat-cyrillic-ext.woff2",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "montserratLatin" },
    { prop: "unicode-range", value: "U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F" },
  ],
});
const geologicaLatin = localFont({
  src: "../fonts/Geologica-latin.woff2",
  weight: "100 900",
  variable: "--font-geologica",
  declarations: [
    { prop: "font-family", value: "geologicaLatin" },
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
});
const geologicaCyrillic = localFont({
  src: "../fonts/Geologica-cyrillic.woff2",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geologicaLatin" },
    { prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  ],
});
const geologicaCyrillicExt = localFont({
  src: "../fonts/Geologica-cyrillic-ext.woff2",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geologicaLatin" },
    { prop: "unicode-range", value: "U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F" },
  ],
});

// Gilroy (GIP-*.otf): the home page's font only, from the original design (class font-home, see dashboard.css).
const gilroy = localFont({
  src: [
    { path: "../fonts/GIP-Regular.otf", weight: "400" },
    { path: "../fonts/GIP-Medium.otf", weight: "500" },
    { path: "../fonts/GIP-SemiBold.otf", weight: "600" },
    { path: "../fonts/GIP-Bold.otf", weight: "700" },
    { path: "../fonts/GIP-ExtraBold.otf", weight: "800" },
  ],
  variable: "--font-gilroy",
  display: "swap",
  preload: false, // /tasks never uses it
});

// The latin pieces carry the CSS variables (--font-montserrat, --font-geologica: same family names as the other
// pieces); the class names of the other pieces are added only so their @font-face rules are always emitted.
const fonts = [
  montserratLatin.variable,
  geologicaLatin.variable,
  gilroy.variable,
  ...[montserratCyrillic, montserratCyrillicExt, geologicaCyrillic, geologicaCyrillicExt].map((f) => f.className),
].join(" ");

export const metadata: Metadata = {
  title: "Сургалтын албаны хүсэлтийн тойм",
  description: "Kaneo-гийн оюутны хүсэлтийн шууд мэдээлэл",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="mn" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
