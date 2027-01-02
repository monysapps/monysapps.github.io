import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

export default function BrowseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteNav />
      <main id="main" tabIndex={-1} className="min-h-svh outline-none">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
