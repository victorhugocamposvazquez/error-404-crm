import type { Metadata, Viewport } from "next";
import "./globals.css";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { UpdateBanner } from "@/components/layout/UpdateBanner";

export const metadata: Metadata = {
  title: "Error 404 · CRM & Operativa",
  description:
    "CRM de Error 404: el trabajo de hoy, oportunidades, clientes, proyectos y el chat de cada equipo.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Error 404 CRM",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0d" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-dvh w-full overflow-hidden bg-canvas text-ink antialiased">
        {children}
        <UpdateBanner />
      </body>
    </html>
  );
}
