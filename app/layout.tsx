import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import {
  DEFAULT_THEME,
  THEME_COOKIE,
  decodeTheme,
  themeToCssVars,
} from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Our Diary",
  description: "A shared journal for couples",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const theme =
    decodeTheme(cookieStore.get(THEME_COOKIE)?.value) ?? DEFAULT_THEME;

  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        style={themeToCssVars(theme)}
        className={`${geistSans.variable} ${geistMono.variable} min-h-full flex flex-col antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
