import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Speaking Mock Assessor",
  description: "Practise the IELTS and CEFR Multilevel speaking tests and get AI feedback.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site no-print">
          <a href="/">🎙️ Speaking Mock Assessor</a>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
