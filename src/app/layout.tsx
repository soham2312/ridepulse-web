import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RidePulse — Group Rides & Live Tracking",
  description: "Plan group rides, share live locations & stops, and ride with friends.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
