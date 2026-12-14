import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gamenjoy",
  description:
    "Plataforma social tipo Letterboxd para videojuegos: sincroniza Steam, registra playthroughs y comparte reseñas sin spoilers.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerList = await headers();
  const locale = headerList.get("x-gamenjoy-locale") === "en" ? "en" : "es";

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-[#0b0f17] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
