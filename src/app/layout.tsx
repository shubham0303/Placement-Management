import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Placement Management System",
  description:
    "Campus placement portal connecting students, placement officers, and recruiters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
