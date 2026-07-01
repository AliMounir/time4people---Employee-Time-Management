import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Time4Ppl",
  description: "A clean HR time, leave, approvals, and org management tool for small teams."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
