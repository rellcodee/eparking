import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";

export const metadata: Metadata = {
  title: "eParking Go-Digital | Sistem Manajemen & Reservasi Parkir",
  description:
    "Aplikasi E-Parking Hibrida (Reservasi Mandiri QR & POS Gerbang Kasir)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F5F6F8] text-[#101828] font-sans">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
