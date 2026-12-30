import type { Metadata, Viewport } from "next";
import { Hahmlet } from "next/font/google";
import "./globals.css";
import { LibraryProvider } from "@/components/library/library-provider";
import { TabBar } from "@/components/library/site-header";
import { getLibrary } from "@/lib/data/library";

const hahmlet = Hahmlet({ weight: "700", preload: false, variable: "--font-hahmlet" });

export const revalidate = 60 // 60초 캐싱

export const metadata: Metadata = {
  title: { default: "아고나락", template: "%s - 아고나락" },
  description: "독서 모임 아고나락의 책장",
  icons: {
    icon: '/icon.png',
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const library = await getLibrary()

  return (
    <html lang="ko" className={hahmlet.variable}>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="antialiased">
        <LibraryProvider library={library}>
          <main>{children}</main>
          <TabBar />
        </LibraryProvider>
      </body>
    </html>
  );
}
