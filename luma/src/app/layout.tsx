import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { MotionRoot } from "@/components/motion-root";
import "./globals.css";

const instrument = localFont({
  src: "../fonts/InstrumentSans.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Luma", template: "%s · Luma" },
  description: "Stream Blender's open movies. Free, legal and beautiful.",
};

export const viewport: Viewport = {
  themeColor: "#07080c",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={instrument.variable}>
      <body>
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
