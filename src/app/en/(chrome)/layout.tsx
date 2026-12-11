import { Footer } from "@/components/sites/auravozdovac/Footer";
import { Navbar } from "@/components/sites/auravozdovac/Navbar";
import { HtmlLang } from "@/components/sites/auravozdovac/HtmlLang";
import { WhatsAppFloat } from "@/components/sites/auravozdovac/WhatsAppFloat";

export default function EnSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HtmlLang lang="en" />
      <Navbar locale="en" />
      <main className="flex-1">{children}</main>
      <Footer locale="en" />
      <WhatsAppFloat floating />
    </>
  );
}