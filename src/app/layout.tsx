import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LACI KESRA — Ketersediaan Barang Habis Pakai",
  description:
    "Cek ketersediaan barang habis pakai di Bagian Kesejahteraan Rakyat Kabupaten Kediri sebelum mengajukan permintaan.",
  applicationName: "LACI KESRA",
  keywords: [
    "LACI KESRA",
    "barang habis pakai",
    "Kesejahteraan Rakyat",
    "Kabupaten Kediri",
    "inventaris",
    "ATK",
  ],
  openGraph: {
    title: "LACI KESRA — Ketersediaan Barang Habis Pakai",
    description:
      "Dashboard ketersediaan barang habis pakai Bagian Kesejahteraan Rakyat Kabupaten Kediri.",
    siteName: "LACI KESRA",
    locale: "id_ID",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1c5b47",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas font-sans text-ink">
        {children}
      </body>
    </html>
  );
}
