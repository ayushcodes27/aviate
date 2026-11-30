import { Suspense } from 'react';
import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Providers from "@/components/Providers";
import CommandPalette from "@/components/CommandPalette";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"]
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"]
});

export const metadata: Metadata = {
  title: "Aviate Analytics",
  description: "Historical flight operations analytics platform",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('aviate-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Providers>
          <Suspense fallback={<div style={{ height: '64px', borderBottom: '1px solid var(--border-hairline)' }} />}>
            <Navbar />
          </Suspense>
          <Suspense fallback={null}>
            <CommandPalette />
          </Suspense>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
