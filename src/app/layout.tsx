import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cyber Detective - Master the Art of Cybersecurity",
  description:
    "Join the elite force of Cyber Detectives. Solve real-world missions, analyze with AI, and earn your stripes in the ultimate gamified learning arena.",
  icons: {
    icon: "/logo/main logo.png",
    shortcut: "/logo/main logo.png",
    apple: "/logo/main logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" type="image/png" href="/logo/main logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800;900&family=JetBrains+Mono:wght@500&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="bg-surface-bright-canvas text-on-background font-body-md overflow-x-hidden relative">
        {children}
      </body>
    </html>
  );
}
