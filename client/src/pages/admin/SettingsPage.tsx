import { AlertCircle, AudioLines, Building2, Globe, RotateCcw, Save, Search, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorState, Skeleton, Spinner } from "../../components/Feedback";
import { AdminField, type AdminFieldDef } from "../../components/admin/fields";
import { AdminNotice, AdminPageHead } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { useSite } from "../../context/SiteContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { formFromDoc, payloadFromForm, toFieldErrors, validateRequired } from "../../lib/admin";
import { ApiError, errorMessage } from "../../lib/api";
import { cx, formatDateTime } from "../../lib/format";
import { getSettingsAdmin, updateSettingAdmin } from "../../services/admin";
import type { SettingKey, SettingsMap } from "../../types";

/* -------------------------------------------------------------------------- */
/*  Field definitions per settings tab                                        */
/* -------------------------------------------------------------------------- */

interface SettingsTabDef {
  key: SettingKey;
  label: string;
  title: string;
  description: string;
  icon: typeof Building2;
  previewPath: string;
  previewLabel: string;
  fields: AdminFieldDef[];
}

const SITE_FIELDS: AdminFieldDef[] = [
  {
    name: "brandName",
    label: "Brand name",
    type: "text",
    required: true,
    help: "Short brand name used in lockups and titles.",
  },
  {
    name: "artistName",
    label: "Artist name",
    type: "text",
    required: true,
    help: "The legal / real name shown alongside the stage name.",
  },
  {
    name: "tagline",
    label: "Tagline",
    type: "text",
    required: true,
    help: "The lead statement used on the home page hero.",
  },
  {
    name: "subTagline",
    label: "Sub-tagline",
    type: "textarea",
    rows: 2,
    help: "One supporting sentence under the tagline and in search previews.",
  },
  {
    name: "bookingEmail",
    label: "Public booking email",
    type: "email",
    required: true,
    help: "Shown on the booking page. Only publish an address the artist has confirmed is correct.",
  },
  {
    name: "bookingNote",
    label: "Booking email note",
    type: "textarea",
    rows: 2,
    help: "Shown beneath the booking email — use it to flag whether the address is confirmed.",
  },
  {
    name: "availabilityNote",
    label: "Availability note",
    type: "textarea",
    rows: 2,
    help: "Optional short line about booking availability. Leave empty to hide it. Do not invent availability windows.",
  },
  {
    name: "location",
    label: "Based in",
    type: "text",
    placeholder: "Polokwane, Limpopo, South Africa",
  },
  {
    name: "credit",
    label: "Footer credit",
    type: "text",
    placeholder: "Developed by CM Software Solutions",
  },
  {
    name: "creditUrl",
    label: "Credit URL",
    type: "text",
    placeholder: "/… or https://…",
    help: "Optional site path (/...) or full https:// link for the footer credit. Leave empty for plain text.",
  },
];

const SEO_FIELDS: AdminFieldDef[] = [
  {
    name: "defaultTitle",
    label: "Default site title",
    type: "text",
    required: true,
    help: "Used on the home page and as the fallback title for pages without their own.",
  },
  {
    name: "titleTemplate",
    label: "Title template",
    type: "text",
    required: true,
    placeholder: "%s | Hitboss SA",
    help: "Wrap “%s” where the page title should appear. Example: “%s | Hitboss SA”.",
  },
  {
    name: "description",
    label: "Meta description",
    type: "textarea",
    rows: 3,
    required: true,
    help: "Default search and social description (aim for 140–160 characters).",
  },
  {
    name: "keywords",
    label: "Keywords",
    type: "tags",
    rows: 4,
    placeholder: "Hitboss SA\nLekompo\nLekompo Balcony Mix",
    help: "One keyword or phrase per line. Used as a light-weight meta keywords tag.",
  },
  {
    name: "ogImage",
    label: "Default share image",
    type: "image",
    help: "1200 × 630 recommended. Shown when pages are shared on social platforms unless they have their own artwork.",
  },
  {
    name: "siteUrl",
    label: "Canonical site URL",
    type: "url",
    placeholder: "https://www.example.com",
    help: "The production domain (no trailing slash). Used for canonical links, Open Graph URLs and structured data until the final domain is confirmed. Leave empty to omit canonical URLs.",
  },
];

const BALCONY_FIELDS: AdminFieldDef[] = [
  {
    name: "title",
    label: "Page title",
    type: "text",
    required: true,
    help: "The name of the series as shown on the dedicated page and home section.",
  },
  {
    name: "kicker",
    label: "Kicker",
    type: "text",
    placeholder: "A Hitboss SA platform",
    help: "Small uppercase label above the title.",
  },
  {
    name: "subtitle",
    label: "Subtitle",
    type: "text",
    placeholder: "From the balcony to the Rugby Field.",
  },
  {
    name: "intro",
    label: "Introduction",
    type: "textarea",
    rows: 4,
    help: "A short factual description of the platform. Avoid unverified claims.",
  },
  {
    name: "highlights",
    label: "Highlights",
    type: "tags",
    rows: 5,
    placeholder: "One factual highlight per line",
    help: "Short factual points shown as a list (editions, milestones, platforms). One per line.",
  },
  {
    name: "note",
    label: "Booking / editions note",
    type: "textarea",
    rows: 3,
    help: "Optional note about upcoming editions or enquiries. You can also mark details as awaiting confirmation.",
  },
  {
    name: "ctaLabel",
    label: "Call-to-action label",
    type: "text",
    placeholder: "Enquire about the next edition",
  },
  {
    name: "ctaUrl",
    label: "Call-to-action link",
    type: "text",
    placeholder: "/book",
    help: "Site path (/book) or full https:// URL. Leave the label empty to hide the button.",
  },
];

const TABS: SettingsTabDef[] = [
  {
    key: "site",
    label: "Site",
    title: "Site identity",
    description: "Brand name, tagline, booking contact details and the footer credit used across the public website.",
    icon: Building2,
    previewPath: "/",
    previewLabel: "View home page",
    fields: SITE_FIELDS,
  },
  {
    key: "seo",
    label: "SEO & sharing",
    title: "SEO & sharing",
    description: "Default search title, meta description, keywords, share image and canonical site URL.",
    icon: Globe,
    previewPath: "/",
    previewLabel: "View home page",
    fields: SEO_FIELDS,
  },
  {
    key: "balconyMix",
    label: "Balcony Mix",
    title: "Lekompo Balcony Mix page",
    description: "Copy for the dedicated Lekompo Balcony Mix page and the matching home page section. Events and releases in the series are managed under Events and Music.",
    icon: AudioLines,
    previewPath: "/lekompo-balcony-mix",
    previewLabel: "View Balcony Mix page",
    fields: BALCONY_FIELDS,
  },
];

function isTabKey(value: string | null): value is SettingKey {
  return value === "site" || value === "seo" || value === "balconyMix";
}

function formFor<K extends SettingKey>(settings: SettingsMap, tab: SettingsTabDef & { key: K }): Record<string, unknown> {
  return formFromDoc(settings[tab.key] as unknown as Record<string, unknown>, tab.fields);
}

function SettingsSkeleton() {
  return (
    <div className="ad-form-skeleton" role="status" aria-label="Loading settings">
      <Skeleton className="ad-form-skeleton__block ad-form-skeleton__block--tall" />
      <Skeleton className="ad-form-skeleton__block" />
    </div>
  );
}

export function SettingsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const { refresh: refreshSite } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeKey: SettingKey = isTabKey(tabParam) ? tabParam : "site";
  const activeTab = TABS.find((tab) => tab.key === activeKey) ?? TABS[0];

  const { data, error, reload } = useAsync<SettingsMap>((signal) => getSettingsAdmin(token ?? "", signal), [token]);

  const [drafts, setDrafts] = useState<Record<SettingKey, Record<string, unknown>> | null>(null);
  const [baselines, setBaselines] = useState<Record<SettingKey, Record<string, unknown>> | null>(null);
  const [savedAt, setSavedAt] = useState<Partial<Record<SettingKey, string | null>>>({});
  const [errors, setErrors] = useState<Partial<Record<SettingKey, Record<string, string>>>>({});
  const [formError, setFormError] = useState<Partial<Record<SettingKey, string | null>>>({});
  const [savingKey, setSavingKey] = useState<SettingKey | null>(null);

  useEffect(() => {
    if (!data) return;
    const nextDrafts = {} as Record<SettingKey, Record<string, unknown>>;
    const nextBaselines = {} as Record<SettingKey, Record<string, unknown>>;
    for (const tab of TABS) {
      nextDrafts[tab.key] = formFor(data, tab);
      nextBaselines[tab.key] = formFor(data, tab);
    }
    setDrafts(nextDrafts);
    setBaselines(nextBaselines);
    setSavedAt({});
  }, [data]);

  const dirtyMap = useMemo(() => {
    const out: Partial<Record<SettingKey, boolean>> = {};
    if (drafts && baselines) {
      for (const tab of TABS) {
        out[tab.key] = JSON.stringify(drafts[tab.key]) !== JSON.stringify(baselines[tab.key]);
      }
    }
    return out;
  }, [drafts, baselines]);

  function selectTab(key: SettingKey) {
    const params = new URLSearchParams(searchParams);
    if (key === "site") params.delete("tab");
    else params.set("tab", key);
    setSearchParams(params, { replace: true });
  }

  function handleChange(name: string, value: unknown) {
    setDrafts((prev) => (prev ? { ...prev, [activeKey]: { ...prev[activeKey], [name]: value } } : prev));
    setFormError((prev) => ({ ...prev, [activeKey]: null }));
    setErrors((prev) => {
      const current = prev[activeKey];
      if (!current || !current[name]) return prev;
      const next = { ...current };
      delete next[name];
      return { ...prev, [activeKey]: next };
    });
  }

  function resetActive() {
    if (!baselines) return;
    setDrafts((prev) => (prev ? { ...prev, [activeKey]: { ...baselines[activeKey] } } : prev));
    setErrors((prev) => ({ ...prev, [activeKey]: {} }));
    setFormError((prev) => ({ ...prev, [activeKey]: null }));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drafts || savingKey) return;
    const form = drafts[activeKey];
    const required = validateRequired(form, activeTab.fields);
    if (Object.keys(required).length > 0) {
      setErrors((prev) => ({ ...prev, [activeKey]: required }));
      setFormError((prev) => ({ ...prev, [activeKey]: "Please complete the highlighted fields." }));
      return;
    }

    setSavingKey(activeKey);
    setFormError((prev) => ({ ...prev, [activeKey]: null }));
    setErrors((prev) => ({ ...prev, [activeKey]: {} }));
    const payload = payloadFromForm(form, activeTab.fields);
    const key = activeKey;
    const fields = activeTab.fields;

    try {
      const updated = await updateSettingAdmin(token ?? "", key, payload);
      const nextForm = formFromDoc(updated as unknown as Record<string, unknown>, fields);
      setDrafts((prev) => (prev ? { ...prev, [key]: nextForm } : prev));
      setBaselines((prev) => (prev ? { ...prev, [key]: nextForm } : prev));
      setSavedAt((prev) => ({ ...prev, [key]: new Date().toISOString() }));
      refreshSite();
      toast.success(`${TABS.find((tab) => tab.key === key)?.title ?? "Settings"} saved.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = toFieldErrors(err.errors);
        setErrors((prev) => ({ ...prev, [key]: mapped }));
        setFormError((prev) => ({
          ...prev,
          [key]: err.errors.length > 0 ? "Please check the highlighted fields and try again." : err.message,
        }));
      } else {
        setFormError((prev) => ({ ...prev, [key]: errorMessage(err) }));
      }
    } finally {
      setSavingKey(null);
    }
  }

  const activeDirty = Boolean(dirtyMap[activeKey]);
  const activeErrors = errors[activeKey] ?? {};
  const activeFormError = formError[activeKey] ?? null;
  const saving = savingKey !== null;

  if (error && !data) {
    return (
      <div className="ad-page">
        <Seo title="Site settings" noIndex />
        <AdminPageHead eyebrow="Website" title="Site settings" />
        <ErrorState title="Unable to load settings" message={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="ad-page ad-page--form">
      <Seo title="Site settings" noIndex />
      <AdminPageHead
        eyebrow="Website"
        title="Site settings"
        description="Global copy and configuration for the public website. Changes go live as soon as you save — nothing here needs a rebuild."
        actions={
          <a className="btn btn--ghost btn--sm" href={activeTab.previewPath} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" /> {activeTab.previewLabel}
          </a>
        }
      />

      <div className="ad-settings-tabs" role="tablist" aria-label="Settings sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`settings-tab-${tab.key}`}
              aria-selected={isActive}
              aria-controls="settings-panel"
              className={cx("ad-settings-tab", isActive && "is-active")}
              onClick={() => selectTab(tab.key)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{tab.label}</span>
              {dirtyMap[tab.key] && <span className="ad-settings-tab__dot" aria-label="Unsaved changes" />}
            </button>
          );
        })}
      </div>

      {!drafts || !baselines ? (
        <SettingsSkeleton />
      ) : (
        <form
          id="settings-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeKey}`}
          className="ad-form ad-form--page"
          onSubmit={handleSave}
          noValidate
        >
          <section className="ad-panel ad-panel--form">
            <div className="ad-panel__head ad-panel__head--form">
              <div>
                <h2 className="ad-panel__title">{activeTab.title}</h2>
                <p className="ad-panel__desc">{activeTab.description}</p>
              </div>
              <activeTab.icon size={18} aria-hidden="true" className="ad-panel__icon" />
            </div>

            {activeKey === "site" && (
              <div className="ad-form__note">
                <AdminNotice tone="warning">
                  <Search size={15} aria-hidden="true" />
                  <p>
                    Only publish contact details and claims that the artist has confirmed. The booking email is shown on the
                    public booking page as entered here — keep the booking note accurate if the address is still awaiting final
                    confirmation.
                  </p>
                </AdminNotice>
              </div>
            )}

            {activeKey === "seo" && (
              <div className="ad-form__note">
                <AdminNotice tone="info">
                  <AlertCircle size={15} aria-hidden="true" />
                  <p>
                    Canonical links, Open Graph URLs and structured data use the canonical site URL. Leave it empty until the
                    production domain is confirmed. After changing it, regenerate the static sitemap and robots files with{" "}
                    <code>SITE_URL=https://your-domain npm run sitemap</code>.
                  </p>
                </AdminNotice>
              </div>
            )}

            {activeKey === "balconyMix" && (
              <div className="ad-form__note">
                <AdminNotice tone="info">
                  <AudioLines size={15} aria-hidden="true" />
                  <p>
                    Editions are managed under{" "}
                    <a href="/admin/events" className="text-link">
                      Events
                    </a>{" "}
                    (series “Lekompo Balcony Mix”) and the Balcony Mix EPs under{" "}
                    <a href="/admin/music" className="text-link">
                      Music
                    </a>
                    . This tab only controls the page copy.
                  </p>
                </AdminNotice>
              </div>
            )}

            {activeFormError && (
              <div className="form-alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{activeFormError}</span>
              </div>
            )}

            <div className="ad-form__grid">
              {activeTab.fields.map((def) => (
                <AdminField
                  key={`${activeKey}-${def.name}`}
                  def={def}
                  value={drafts[activeKey][def.name]}
                  error={activeErrors[def.name]}
                  onChange={handleChange}
                  idPrefix={`setting-${activeKey}`}
                />
              ))}
            </div>
          </section>

          <div className="ad-form__actions ad-form__actions--sticky">
            <div className="ad-save-state">
              {dirtyMap[activeKey] ? (
                <span className="ad-save-state__dirty">Unsaved changes</span>
              ) : savedAt[activeKey] ? (
                <span>Saved {formatDateTime(savedAt[activeKey] as string)}</span>
              ) : (
                <span>No unsaved changes</span>
              )}
            </div>
            <div className="ad-form__actions-buttons">
              <button type="button" className="btn btn--ghost btn--sm" onClick={resetActive} disabled={!activeDirty || saving}>
                <RotateCcw size={15} aria-hidden="true" /> Reset
              </button>
              <button type="submit" className="btn btn--primary btn--sm" disabled={!activeDirty || saving}>
                {saving ? <Spinner size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
                {saving ? "Saving…" : `Save ${activeTab.label}`}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
