import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store-context";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { SearchOverlay } from "@/components/SearchOverlay";
import { QuickViewModal, ToastNotice } from "@/components/QuickViewModal";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WiWU Mongolia — Premium Smart Tech Commerce | Албан ёсны дэлгүүр",
  description:
    "Хонг Конгийн WiWU технологийн дагалдах хэрэгслийн Монгол дахь албан ёсны дэлгүүр. Цүнх, кейс, цэнэглэгч, Type-C Hub, аудио, keyboard & mouse — 6 сарын баталгаатай.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" className={`${manrope.variable} ${spaceGrotesk.variable}`}>
      <body>
        <StoreProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <CartDrawer />
          <SearchOverlay />
          <QuickViewModal />
          <ToastNotice />
        </StoreProvider>
      </body>
    </html>
  );
}
