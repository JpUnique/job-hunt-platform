import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "cv-forge" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">cv-forge</Link>
          <Link href="/tailor">Tailor a CV</Link>
          <Link href="/jobs">Jobs</Link>
          <Link href="/tracker">Tracker</Link>
          <Link href="/portfolio">Portfolio</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
