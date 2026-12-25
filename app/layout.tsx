import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import { christmas, storyCopy } from "@/lib/christmas";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Christmas Thread",
  description: storyCopy(christmas).prelude,
  openGraph: {
    title: "The Christmas Thread",
    description: storyCopy(christmas).prelude,
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#071321" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang={christmas.language}><body>{children}</body></html>;
}
