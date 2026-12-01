import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Error 404 · CRM & Operativa",
  description:
    "CRM calmado y operativo para gestión de captación, clientes, proyectos, tareas y chats contextuales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAF9F6] text-[#1C1917] antialiased">
        {children}
      </body>
    </html>
  );
}
