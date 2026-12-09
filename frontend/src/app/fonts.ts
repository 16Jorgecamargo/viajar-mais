import localFont from "next/font/local";

export const serif = localFont({
  src: [
    { path: "../../public/assets/fonts/source-serif-4-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../../public/assets/fonts/source-serif-4-latin-700-italic.woff2", weight: "700", style: "italic" },
    { path: "../../public/assets/fonts/source-serif-4-latin-800-italic.woff2", weight: "800", style: "italic" },
  ],
  variable: "--font-source-serif",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const sans = localFont({
  src: [
    { path: "../../public/assets/fonts/fira-sans-condensed-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/assets/fonts/fira-sans-condensed-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../public/assets/fonts/fira-sans-condensed-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-fira",
  display: "swap",
  fallback: ["Arial Narrow", "sans-serif"],
});
