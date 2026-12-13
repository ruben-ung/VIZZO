import type { Metadata } from "next";
import { Geist, Rethink_Sans } from "next/font/google";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
const display = Rethink_Sans({ variable: "--font-display", subsets: ["latin", "latin-ext"], weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Vizzo · Recepția care nu închide niciodată", template: "%s · Vizzo" },
  description: "Asistent AI pentru clinici private: răspunde pacienților în română, 24/7, și face programări reale, pe fiecare medic.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
