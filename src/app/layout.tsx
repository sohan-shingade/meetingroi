import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeetingROI — Your meetings have a price tag",
  description:
    "Calculate the real dollar cost of every meeting, collect usefulness ratings, and get weekly cost reports.",
  openGraph: {
    title: "MeetingROI — Your meetings have a price tag",
    description:
      "Find out which meetings are worth it. Track costs, rate meetings, get weekly reports.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#0a0a18] text-[#e8e8f0]">
        {children}
      </body>
    </html>
  );
}
