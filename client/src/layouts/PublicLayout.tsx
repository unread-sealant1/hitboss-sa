import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import { ScrollProgress } from "../components/ScrollProgress";
import { useSite } from "../context/SiteContext";
import { Footer } from "./Footer";
import { Header } from "./Header";

/**
 * Public site shell: fixed header, animated page transitions, footer and the
 * global MusicGroup / Person JSON-LD graph.
 */
export function PublicLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const { settings, socials } = useSite();

  // Scroll to top on navigation, or to the #hash target when present.
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "auto", block: "start" });
      }, 140);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Site-wide structured data (artist identity + website).
  useEffect(() => {
    const configured = settings.seo.siteUrl.trim().replace(/\/+$/, "");
    const origin = configured || window.location.origin;
    const graph = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Person",
          "@id": `${origin}/#clarence-mangena`,
          name: settings.site.artistName || "Clarence Mangena",
          alternateName: "Hitboss SA",
          jobTitle: ["Music producer", "DJ"],
          nationality: "South African",
          homeLocation: { "@type": "Place", name: "Polokwane, Limpopo, South Africa" },
          url: `${origin}/about`,
        },
        {
          "@type": "MusicGroup",
          "@id": `${origin}/#hitboss-sa`,
          name: "Hitboss SA",
          alternateName: ["Hitboss RSA", settings.site.artistName].filter(Boolean),
          genre: "Lekompo",
          foundingLocation: { "@type": "Place", name: "Limpopo, South Africa" },
          member: { "@id": `${origin}/#clarence-mangena` },
          url: `${origin}/`,
          image: `${origin}${settings.seo.ogImage || "/assets/images/og-image.jpg"}`,
          sameAs: socials.map((social) => social.url),
        },
        {
          "@type": "WebSite",
          "@id": `${origin}/#website`,
          name: settings.site.brandName || "Hitboss SA",
          url: `${origin}/`,
          inLanguage: "en-ZA",
          publisher: { "@id": `${origin}/#hitboss-sa` },
        },
      ],
    };
    let script = document.getElementById("site-jsonld") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "site-jsonld";
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(graph);
  }, [settings, socials]);

  return (
    <div className="site">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ScrollProgress />
      <Header />
      <main id="main" tabIndex={-1} className="site-main">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
