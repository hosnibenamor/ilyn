import type { Metadata, Viewport } from "next";
import { Lalezar, Readex_Pro } from "next/font/google";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import "./globals.css";

const display = Lalezar({ subsets: ["arabic", "latin"], weight: "400", variable: "--font-display", display: "swap" });
const body = Readex_Pro({ subsets: ["arabic", "latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "إيلين | الدراما الليبية والعربية", template: "%s | إيلين" },
  description: "شاهد أفضل المسلسلات الليبية والعربية بلا إعلانات، باشتراك شهري أو سنوي.",
};
export const viewport: Viewport = { themeColor: "#170a0e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${display.variable} ${body.variable}`}>
      <body>
        {(process.env.PAYMENTS_MODE ?? "mock") === "mock" && (
          <div className="trial" role="note">نسخة تجريبية: لا يتم أي دفع حقيقي، والمسلسلات المعروضة أمثلة.</div>
        )}
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
