import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAsync } from "../hooks/useAsync";
import { FALLBACK_BALCONY_MIX, FALLBACK_SEO, FALLBACK_SITE } from "../lib/constants";
import { getSite } from "../services/public";
import type { SettingsMap, SocialLink } from "../types";

interface SiteContextValue {
  settings: SettingsMap;
  socials: SocialLink[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload } = useAsync((signal) => getSite(signal), []);

  const value = useMemo<SiteContextValue>(() => {
    const settings: SettingsMap = {
      site: { ...FALLBACK_SITE, ...(data?.settings?.site ?? {}) },
      seo: { ...FALLBACK_SEO, ...(data?.settings?.seo ?? {}) },
      balconyMix: { ...FALLBACK_BALCONY_MIX, ...(data?.settings?.balconyMix ?? {}) },
    };
    return {
      settings,
      socials: data?.socials ?? [],
      loading,
      error,
      refresh: reload,
    };
  }, [data, loading, error, reload]);

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>.");
  return ctx;
}
