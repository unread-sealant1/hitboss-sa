import { AlertCircle, BookOpen, ExternalLink, Quote, Save, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorState, Skeleton, Spinner } from "../../components/Feedback";
import { AdminField, PairsField, type AdminFieldDef, type PairRow } from "../../components/admin/fields";
import { AdminPageHead, AdminNotice } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { toFieldErrors } from "../../lib/admin";
import { ApiError, errorMessage } from "../../lib/api";
import { VERIFICATION_OPTIONS } from "../../lib/constants";
import { formatDateTime } from "../../lib/format";
import { getBiographyAdmin, updateBiographyAdmin } from "../../services/admin";
import type { Biography, VerificationStatus } from "../../types";

const IMAGE_FIELD: AdminFieldDef = {
  name: "image",
  label: "Portrait / image",
  type: "image",
  help: "Editorial or atmospheric imagery for the About page. Do not use AI-generated faces to represent the artist.",
};

interface BioForm {
  headline: string;
  subheadline: string;
  introduction: string;
  image: string;
  paragraphs: PairRow[];
  pullQuoteText: string;
  pullQuoteAttribution: string;
  facts: PairRow[];
  sources: PairRow[];
  verificationStatus: VerificationStatus;
  verificationNote: string;
}

function biographyToForm(bio: Biography): BioForm {
  return {
    headline: bio.headline ?? "",
    subheadline: bio.subheadline ?? "",
    introduction: bio.introduction ?? "",
    image: bio.image ?? "",
    paragraphs: (bio.paragraphs ?? []).map((row) => ({ heading: row.heading ?? "", body: row.body ?? "" })),
    pullQuoteText: bio.pullQuote?.text ?? "",
    pullQuoteAttribution: bio.pullQuote?.attribution ?? "",
    facts: (bio.facts ?? []).map((row) => ({ label: row.label ?? "", value: row.value ?? "" })),
    sources: (bio.sources ?? []).map((row) => ({ label: row.label ?? "", url: row.url ?? "" })),
    verificationStatus: bio.verificationStatus ?? "reported",
    verificationNote: bio.verificationNote ?? "",
  };
}

function BiographySkeleton() {
  return (
    <div className="ad-form-skeleton" role="status" aria-label="Loading biography">
      <Skeleton className="ad-form-skeleton__block" />
      <Skeleton className="ad-form-skeleton__block ad-form-skeleton__block--tall" />
      <Skeleton className="ad-form-skeleton__block" />
    </div>
  );
}

export function BiographyPage() {
  const { token } = useAuth();
  const toast = useToast();
  const { data, error, reload } = useAsync<Biography>((signal) => getBiographyAdmin(token ?? "", signal), [token]);

  const [form, setForm] = useState<BioForm | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setForm(biographyToForm(data));
      setDirty(false);
      setErrors({});
      setSavedAt(data.updatedAt);
    }
  }, [data]);

  function patch(partial: Partial<BioForm>) {
    setForm((prev) => (prev ? { ...prev, ...partial } : prev));
    setDirty(true);
    setFormError(null);
    setErrors((prev) => {
      const keys = Object.keys(partial);
      if (!keys.some((key) => prev[key])) return prev;
      const next = { ...prev };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || saving) return;

    const cleanParagraphs = form.paragraphs
      .filter((row) => (row.heading ?? "").trim() || (row.body ?? "").trim())
      .map((row) => ({ heading: row.heading ?? "", body: row.body ?? "" }));
    const cleanFacts = form.facts
      .filter((row) => (row.label ?? "").trim() || (row.value ?? "").trim())
      .map((row) => ({ label: row.label ?? "", value: row.value ?? "" }));
    const cleanSources = form.sources
      .filter((row) => (row.label ?? "").trim() || (row.url ?? "").trim())
      .map((row) => ({ label: row.label ?? "", url: row.url ?? "" }));

    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const updated = await updateBiographyAdmin(token ?? "", {
        headline: form.headline,
        subheadline: form.subheadline,
        introduction: form.introduction,
        image: form.image,
        paragraphs: cleanParagraphs,
        pullQuote: { text: form.pullQuoteText, attribution: form.pullQuoteAttribution },
        facts: cleanFacts,
        sources: cleanSources,
        verificationStatus: form.verificationStatus,
        verificationNote: form.verificationNote,
      });
      setForm(biographyToForm(updated));
      setDirty(false);
      setSavedAt(updated.updatedAt);
      toast.success("Biography saved.");
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = toFieldErrors(err.errors);
        setErrors(mapped);
        setFormError(err.errors.length > 0 ? "Please check the highlighted sections and try again." : err.message);
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  if (error && !data) {
    return (
      <div className="ad-page">
        <AdminPageHead eyebrow="Website" title="Biography" />
        <ErrorState title="Unable to load the biography" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="ad-page">
        <AdminPageHead eyebrow="Website" title="Biography" description="Loading the biography…" />
        <BiographySkeleton />
      </div>
    );
  }

  const statusOptions = VERIFICATION_OPTIONS;

  return (
    <div className="ad-page ad-page--form">
      <Seo title="Biography" noIndex />
      <AdminPageHead
        eyebrow="Website"
        title="Biography"
        description="The editorial biography and career timeline introduction shown on the About page. Keep every claim factual and sourced."
        actions={
          <>
            <a className="btn btn--ghost btn--sm" href="/about" target="_blank" rel="noopener noreferrer">
              <ExternalLink size={15} aria-hidden="true" /> View About page
            </a>
            <button type="submit" form="biography-form" className="btn btn--primary btn--sm" disabled={saving || !dirty}>
              {saving ? <Spinner size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </button>
          </>
        }
      />

      <div className="ad-save-state">
        {savedAt && <span>Last saved {formatDateTime(savedAt)}</span>}
        {dirty && <span className="ad-save-state__dirty">Unsaved changes</span>}
      </div>

      <form id="biography-form" className="ad-form ad-form--page" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="form-alert" role="alert">
            <AlertCircle size={16} aria-hidden="true" /> <span>{formError}</span>
          </div>
        )}

        <section className="ad-panel ad-panel--form" aria-labelledby="bio-hero">
          <div className="ad-panel__head ad-panel__head--form">
            <div>
              <h2 id="bio-hero" className="ad-panel__title">
                Headline &amp; introduction
              </h2>
              <p className="ad-panel__desc">The opening statement at the top of the About page.</p>
            </div>
            <BookOpen size={18} aria-hidden="true" className="ad-panel__icon" />
          </div>
          <div className="ad-form__grid">
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-headline">
                Headline
              </label>
              <input
                id="bio-headline"
                className="input"
                type="text"
                value={form.headline}
                onChange={(event) => patch({ headline: event.target.value })}
                aria-invalid={Boolean(errors.headline) || undefined}
              />
              {errors.headline && (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" /> {errors.headline}
                </p>
              )}
            </div>
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-subheadline">
                Subheadline
              </label>
              <textarea
                id="bio-subheadline"
                className="textarea textarea--compact"
                rows={2}
                value={form.subheadline}
                onChange={(event) => patch({ subheadline: event.target.value })}
                aria-invalid={Boolean(errors.subheadline) || undefined}
              />
              {errors.subheadline && (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" /> {errors.subheadline}
                </p>
              )}
            </div>
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-introduction">
                Introduction
              </label>
              <textarea
                id="bio-introduction"
                className="textarea"
                rows={4}
                value={form.introduction}
                onChange={(event) => patch({ introduction: event.target.value })}
                aria-invalid={Boolean(errors.introduction) || undefined}
              />
              <p className="field__hint">A short overview paragraph shown beside the subheadline.</p>
            </div>
            <AdminField
              def={IMAGE_FIELD}
              value={form.image}
              error={errors.image}
              onChange={(_name, value) => patch({ image: String(value ?? "") })}
              idPrefix="bio"
            />
          </div>
        </section>

        <section className="ad-panel ad-panel--form" aria-labelledby="bio-sections">
          <div className="ad-panel__head ad-panel__head--form">
            <div>
              <h2 id="bio-sections" className="ad-panel__title">
                Biography sections
              </h2>
              <p className="ad-panel__desc">Long-form editorial sections. Reorder them with the arrows — the public page follows this order.</p>
            </div>
          </div>
          <PairsField
            rows={form.paragraphs}
            fields={[
              { name: "heading", label: "Heading", placeholder: "Section heading" },
              { name: "body", label: "Body", type: "textarea", placeholder: "Section text…" },
            ]}
            addLabel="Add biography section"
            emptyLabel="No sections yet — add the first one."
            onChange={(rows) => patch({ paragraphs: rows })}
          />
          {errors.paragraphs && (
            <p className="field__error" role="alert">
              <AlertCircle size={14} aria-hidden="true" /> {errors.paragraphs}
            </p>
          )}
        </section>

        <section className="ad-panel ad-panel--form" aria-labelledby="bio-quote">
          <div className="ad-panel__head ad-panel__head--form">
            <div>
              <h2 id="bio-quote" className="ad-panel__title">
                Pull quote
              </h2>
              <p className="ad-panel__desc">A verified quote attributed to Hitboss SA or a credible publication. Leave empty to hide the quote.</p>
            </div>
            <Quote size={18} aria-hidden="true" className="ad-panel__icon" />
          </div>
          <div className="ad-form__grid">
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-quote-text">
                Quote <span className="field__optional">optional</span>
              </label>
              <textarea
                id="bio-quote-text"
                className="textarea textarea-compact textarea--compact"
                rows={3}
                value={form.pullQuoteText}
                placeholder="e.g. “I am a lawyer by profession, but my first love remains music.”"
                onChange={(event) => patch({ pullQuoteText: event.target.value })}
                aria-invalid={Boolean(errors.pullQuote) || undefined}
              />
            </div>
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-quote-attribution">
                Attribution <span className="field__optional">optional</span>
              </label>
              <input
                id="bio-quote-attribution"
                className="input"
                type="text"
                value={form.pullQuoteAttribution}
                placeholder="e.g. TshisaLIVE, June 2025"
                onChange={(event) => patch({ pullQuoteAttribution: event.target.value })}
              />
              <p className="field__hint">Always cite where the quote comes from.</p>
            </div>
          </div>
          {errors.pullQuote && (
            <p className="field__error" role="alert">
              <AlertCircle size={14} aria-hidden="true" /> {errors.pullQuote}
            </p>
          )}
        </section>

        <div className="ad-form__two-col">
          <section className="ad-panel ad-panel--form" aria-labelledby="bio-facts">
            <div className="ad-panel__head ad-panel__head--form">
              <div>
                <h2 id="bio-facts" className="ad-panel__title">
                  Quick facts
                </h2>
                <p className="ad-panel__desc">The fact sheet beside the biography (e.g. “Born”, “Based in”).</p>
              </div>
            </div>
            <PairsField
              rows={form.facts}
              fields={[
                { name: "label", label: "Label", placeholder: "e.g. Based in" },
                { name: "value", label: "Value", placeholder: "e.g. Polokwane, Limpopo" },
              ]}
              addLabel="Add fact"
              emptyLabel="No facts yet."
              onChange={(rows) => patch({ facts: rows })}
            />
            {errors.facts && (
              <p className="field__error" role="alert">
                <AlertCircle size={14} aria-hidden="true" /> {errors.facts}
              </p>
            )}
          </section>

          <section className="ad-panel ad-panel--form" aria-labelledby="bio-sources">
            <div className="ad-panel__head ad-panel__head--form">
              <div>
                <h2 id="bio-sources" className="ad-panel__title">
                  Sources
                </h2>
                <p className="ad-panel__desc">Public references listed at the end of the biography. Every source needs a label and a full URL.</p>
              </div>
            </div>
            <PairsField
              rows={form.sources}
              fields={[
                { name: "label", label: "Source label", placeholder: "e.g. TshisaLIVE interview, June 2025" },
                { name: "url", label: "Source URL", type: "url", placeholder: "https://…" },
              ]}
              addLabel="Add source"
              emptyLabel="No sources yet."
              onChange={(rows) => patch({ sources: rows })}
            />
            {errors.sources && (
              <p className="field__error" role="alert">
                <AlertCircle size={14} aria-hidden="true" /> {errors.sources}
              </p>
            )}
          </section>
        </div>

        <section className="ad-panel ad-panel--form" aria-labelledby="bio-verify">
          <div className="ad-panel__head ad-panel__head--form">
            <div>
              <h2 id="bio-verify" className="ad-panel__title">
                Verification
              </h2>
              <p className="ad-panel__desc">Shown to the public alongside the biography so readers can judge the sourcing.</p>
            </div>
            <ShieldCheck size={18} aria-hidden="true" className="ad-panel__icon" />
          </div>
          <div className="ad-form__grid">
            <div className="field af-field">
              <label className="field__label" htmlFor="bio-verification">
                Verification status
              </label>
              <select
                id="bio-verification"
                className="select"
                value={form.verificationStatus}
                onChange={(event) => patch({ verificationStatus: event.target.value as VerificationStatus })}
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field af-field field--full">
              <label className="field__label" htmlFor="bio-verification-note">
                Verification note <span className="field__optional">optional</span>
              </label>
              <textarea
                id="bio-verification-note"
                className="textarea textarea--compact"
                rows={3}
                value={form.verificationNote}
                placeholder="e.g. Every claim is cited in the sources list. Awaiting final sign-off from the artist."
                onChange={(event) => patch({ verificationNote: event.target.value })}
              />
            </div>
          </div>
        </section>

        <div className="ad-form__actions">
          <AdminNotice tone={dirty ? "warning" : "info"}>
            {dirty ? "You have unsaved changes to the biography." : "The biography is up to date."}
          </AdminNotice>
          <button type="submit" className="btn btn--primary" disabled={saving || !dirty}>
            {saving ? <Spinner size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? "Saving…" : "Save biography"}
          </button>
        </div>
      </form>
    </div>
  );
}
