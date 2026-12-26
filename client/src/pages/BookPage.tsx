import { AlertCircle, ArrowUpRight, CheckCircle2, Mail, MapPin } from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Spinner } from "../components/Feedback";
import { PageHeader } from "../components/PageHeader";
import { Seo } from "../components/Seo";
import { useSite } from "../context/SiteContext";
import { ApiError, errorMessage } from "../lib/api";
import {
  BOOKING_CATEGORY_DESCRIPTIONS,
  BOOKING_CATEGORY_LABELS,
  BOOKING_CATEGORY_OPTIONS,
} from "../lib/constants";
import { cx, fromDateInput } from "../lib/format";
import { submitBooking } from "../services/public";
import type { BookingCategory, BookingPayload, BookingResult } from "../types";

interface FormValues {
  name: string;
  email: string;
  phone: string;
  organisation: string;
  category: BookingCategory;
  eventDate: string;
  eventLocation: string;
  budget: string;
  message: string;
  consent: boolean;
}

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RX = /^[+()\-\s0-9.]{6,40}$/;

const FIELD_IDS: Record<string, string> = {
  name: "booking-name",
  email: "booking-email",
  phone: "booking-phone",
  organisation: "booking-organisation",
  category: "booking-category",
  eventDate: "booking-event-date",
  eventLocation: "booking-event-location",
  budget: "booking-budget",
  message: "booking-message",
  consent: "booking-consent",
};

const CATEGORY_KEYS = Object.keys(BOOKING_CATEGORY_LABELS) as BookingCategory[];

function initialCategory(raw: string | null): BookingCategory {
  return raw && (CATEGORY_KEYS as string[]).includes(raw) ? (raw as BookingCategory) : "general";
}

function validate(values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (values.name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!EMAIL_RX.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.phone.trim() && !PHONE_RX.test(values.phone.trim())) {
    errors.phone = "Enter a valid phone number (digits, spaces, + and - only).";
  }
  if (!values.category) errors.category = "Choose an enquiry category.";
  if (values.message.trim().length < 10) errors.message = "Please share a little more detail (at least 10 characters).";
  if (!values.consent) errors.consent = "Please confirm that you agree to be contacted about this enquiry.";
  return errors;
}

/** Booking & contact page: validated enquiry form with spam protection and server error mapping. */
export function BookPage() {
  const { settings } = useSite();
  const site = settings.site;
  const [searchParams] = useSearchParams();

  const [values, setValues] = useState<FormValues>(() => ({
    name: "",
    email: "",
    phone: "",
    organisation: "",
    category: initialCategory(searchParams.get("category")),
    eventDate: "",
    eventLocation: "",
    budget: "",
    message: "",
    consent: false,
  }));
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BookingResult | null>(null);
  const startedAt = useRef<number>(Date.now());

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFormError((prev) => (prev && key !== "consent" ? null : prev));
  }

  function focusFirstError(errorMap: Record<string, string>) {
    const firstKey = Object.keys(FIELD_IDS).find((key) => errorMap[key]);
    if (!firstKey) return;
    const el = document.getElementById(FIELD_IDS[firstKey]);
    if (el) {
      el.focus({ preventScroll: false });
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) {
      focusFirstError(clientErrors);
      return;
    }

    const payload: BookingPayload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      organisation: values.organisation.trim(),
      category: values.category,
      eventDate: fromDateInput(values.eventDate),
      eventLocation: values.eventLocation.trim(),
      budget: values.budget.trim(),
      message: values.message.trim(),
      consent: values.consent,
      website,
      startedAt: startedAt.current,
    };

    setSubmitting(true);
    try {
      const response = await submitBooking(payload);
      setResult(response);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof ApiError && err.errors.length) {
        const mapped: Record<string, string> = {};
        for (const item of err.errors) {
          if (!mapped[item.field]) mapped[item.field] = item.message;
        }
        setErrors(mapped);
        focusFirstError(mapped);
      }
      setFormError(errorMessage(err, "Your enquiry could not be sent. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setResult(null);
    setValues({
      name: "",
      email: "",
      phone: "",
      organisation: "",
      category: "general",
      eventDate: "",
      eventLocation: "",
      budget: "",
      message: "",
      consent: false,
    });
    setErrors({});
    setFormError(null);
    setWebsite("");
    startedAt.current = Date.now();
  }

  const text = (key: keyof FormValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    update(key, event.target.value as never);

  const fieldError = (key: string) =>
    errors[key] ? (
      <p className="field__error" id={`${FIELD_IDS[key]}-error`} role="alert">
        <AlertCircle size={14} aria-hidden="true" /> {errors[key]}
      </p>
    ) : null;

  const aria = (key: string) => ({
    "aria-invalid": Boolean(errors[key]) || undefined,
    "aria-describedby": errors[key] ? `${FIELD_IDS[key]}-error` : undefined,
  });

  return (
    <>
      <Seo
        title="Bookings & enquiries"
        description="Book Hitboss SA for performances, music production, artist collaborations and event partnerships — send a booking enquiry to the official booking desk."
        image="/assets/images/artist-hero.jpg"
        path="/book"
      />

      <PageHeader
        eyebrow="Bookings & enquiries"
        title={
          <>
            BOOK <em className="serif-accent">Hitboss</em>
          </>
        }
        lead="Performances, production work, collaborations and partnerships — tell us what you are planning and the booking desk will take it from there."
        image="/assets/images/artist-hero.jpg"
        aside={<span className="page-head__meta">{site.location}</span>}
      />

      <section className="section book-page" id="booking-form">
        <div className="container book-page__grid">
          <aside className="book-info">
            <div className="book-info__block">
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Enquiry types
              </p>
              <h2 className="display-sm book-info__title">WHAT CAN WE <em className="serif-accent">build?</em></h2>
              <div className="book-cats" role="group" aria-label="Choose an enquiry category">
                {CATEGORY_KEYS.map((category, index) => (
                  <button
                    key={category}
                    type="button"
                    className={cx("book-cat", values.category === category && "is-active")}
                    aria-pressed={values.category === category}
                    onClick={() => update("category", category)}
                  >
                    <span className="book-cat__num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="book-cat__body">
                      <span className="book-cat__label">{BOOKING_CATEGORY_LABELS[category]}</span>
                      <span className="book-cat__desc">{BOOKING_CATEGORY_DESCRIPTIONS[category]}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="book-info__block book-info__block--contact">
              <h3 className="book-info__subtitle">Booking desk</h3>
              <ul className="book-contact">
                {site.bookingEmail && (
                  <li>
                    <Mail size={16} aria-hidden="true" />
                    <a href={`mailto:${site.bookingEmail}`}>{site.bookingEmail}</a>
                  </li>
                )}
                {site.location && (
                  <li>
                    <MapPin size={16} aria-hidden="true" />
                    <span>{site.location}</span>
                  </li>
                )}
              </ul>
              {site.bookingNote && <p className="book-info__note">{site.bookingNote}</p>}
              {site.availabilityNote && <p className="book-info__muted">{site.availabilityNote}</p>}
            </div>

            <div className="book-info__block book-info__block--tips">
              <h3 className="book-info__subtitle">Helpful to include</h3>
              <ul className="book-tips">
                <li>Event date, city and venue (if confirmed)</li>
                <li>Your budget range — optional, but it helps with scoping</li>
                <li>Links to your music, socials or organisation</li>
                <li>A short brief on what you want to achieve</li>
              </ul>
            </div>
          </aside>

          <div className="book-form-wrap">
            {result ? (
              <div className="book-success" role="status" aria-live="polite">
                <span className="book-success__icon" aria-hidden="true">
                  <CheckCircle2 size={34} />
                </span>
                <p className="eyebrow">
                  <span className="eyebrow__mark" aria-hidden="true" />
                  Enquiry received
                </p>
                <h2 className="display-md book-success__title">
                  THANK YOU{values.name.trim() ? `, ${values.name.trim().split(/\s+/)[0].toUpperCase()}` : ""}.
                </h2>
                <p className="book-success__text">
                  Your enquiry has been logged with the booking desk. Keep this reference for any follow-up:
                </p>
                <p className="book-success__ref" aria-label={`Reference ${result.reference}`}>
                  {result.reference}
                </p>
                {site.bookingNote && <p className="book-success__note">{site.bookingNote}</p>}
                <div className="book-success__actions">
                  <button type="button" className="btn btn--primary" onClick={resetForm}>
                    Send another enquiry
                  </button>
                  <Link to="/" className="btn btn--ghost">
                    Back to home
                  </Link>
                </div>
              </div>
            ) : (
              <form className="book-form" onSubmit={handleSubmit} noValidate>
                <div className="book-form__head">
                  <h2 className="display-sm">
                    SEND AN <em className="serif-accent">enquiry</em>
                  </h2>
                  <p className="book-form__required">
                    <span className="field__req">*</span> Required fields
                  </p>
                </div>

                {formError && (
                  <p className="form-alert" role="alert">
                    <AlertCircle size={17} aria-hidden="true" /> {formError}
                  </p>
                )}

                <div className="book-form__grid">
                  <div className={cx("field", errors.name && "is-invalid")}>
                    <label className="field__label" htmlFor={FIELD_IDS.name}>
                      Full name <span className="field__req" aria-hidden="true">*</span>
                    </label>
                    <input
                      id={FIELD_IDS.name}
                      className="input"
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={values.name}
                      onChange={text("name")}
                      {...aria("name")}
                      required
                    />
                    {fieldError("name")}
                  </div>

                  <div className={cx("field", errors.email && "is-invalid")}>
                    <label className="field__label" htmlFor={FIELD_IDS.email}>
                      Email address <span className="field__req" aria-hidden="true">*</span>
                    </label>
                    <input
                      id={FIELD_IDS.email}
                      className="input"
                      type="email"
                      name="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={values.email}
                      onChange={text("email")}
                      {...aria("email")}
                      required
                    />
                    {fieldError("email")}
                  </div>

                  <div className={cx("field", errors.phone && "is-invalid")}>
                    <label className="field__label" htmlFor={FIELD_IDS.phone}>
                      Phone / WhatsApp <span className="field__optional">optional</span>
                    </label>
                    <input
                      id={FIELD_IDS.phone}
                      className="input"
                      type="tel"
                      name="phone"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+27 …"
                      value={values.phone}
                      onChange={text("phone")}
                      {...aria("phone")}
                    />
                    {fieldError("phone")}
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor={FIELD_IDS.organisation}>
                      Organisation <span className="field__optional">optional</span>
                    </label>
                    <input
                      id={FIELD_IDS.organisation}
                      className="input"
                      type="text"
                      name="organisation"
                      autoComplete="organization"
                      placeholder="Brand, promoter, label, venue…"
                      value={values.organisation}
                      onChange={text("organisation")}
                    />
                  </div>

                  <div className={cx("field", errors.category && "is-invalid")}>
                    <label className="field__label" htmlFor={FIELD_IDS.category}>
                      Enquiry category <span className="field__req" aria-hidden="true">*</span>
                    </label>
                    <select
                      id={FIELD_IDS.category}
                      className="select"
                      name="category"
                      value={values.category}
                      onChange={(event) => update("category", event.target.value as BookingCategory)}
                      {...aria("category")}
                    >
                      {BOOKING_CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    {fieldError("category")}
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor={FIELD_IDS.eventDate}>
                      Event date <span className="field__optional">optional</span>
                    </label>
                    <input
                      id={FIELD_IDS.eventDate}
                      className="input"
                      type="date"
                      name="eventDate"
                      min={todayIso}
                      value={values.eventDate}
                      onChange={text("eventDate")}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor={FIELD_IDS.eventLocation}>
                      Event location <span className="field__optional">optional</span>
                    </label>
                    <input
                      id={FIELD_IDS.eventLocation}
                      className="input"
                      type="text"
                      name="eventLocation"
                      placeholder="City, province, venue…"
                      value={values.eventLocation}
                      onChange={text("eventLocation")}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor={FIELD_IDS.budget}>
                      Budget <span className="field__optional">optional</span>
                    </label>
                    <input
                      id={FIELD_IDS.budget}
                      className="input"
                      type="text"
                      name="budget"
                      placeholder="e.g. a range or “to be discussed”"
                      value={values.budget}
                      onChange={text("budget")}
                    />
                  </div>

                  <div className={cx("field", "field--full", errors.message && "is-invalid")}>
                    <label className="field__label" htmlFor={FIELD_IDS.message}>
                      Message <span className="field__req" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id={FIELD_IDS.message}
                      className="textarea"
                      name="message"
                      rows={6}
                      placeholder="Tell us about the event, project or idea — the more detail, the better."
                      value={values.message}
                      onChange={text("message")}
                      {...aria("message")}
                      required
                    />
                    <div className="field__meta">
                      {fieldError("message") || <span className="field__hint">At least 10 characters.</span>}
                      <span className="field__counter">{values.message.length} / 4000</span>
                    </div>
                  </div>
                </div>

                {/* Honeypot — hidden from people, tempting to bots. */}
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="booking-website">Website</label>
                  <input
                    id="booking-website"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </div>

                <label htmlFor={FIELD_IDS.consent} className={cx("checkbox", "book-form__consent", errors.consent && "is-invalid")}>
                  <input
                    id={FIELD_IDS.consent}
                    type="checkbox"
                    checked={values.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    aria-invalid={Boolean(errors.consent) || undefined}
                    aria-describedby={errors.consent ? `${FIELD_IDS.consent}-error` : undefined}
                  />
                  <span className="checkbox__box" aria-hidden="true" />
                  <span className="checkbox__text">
                    I agree to be contacted about this enquiry. My details will only be used to respond to it.
                  </span>
                </label>
                {fieldError("consent")}

                <div className="book-form__submit">
                  <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
                    {submitting ? <Spinner size={17} /> : <ArrowUpRight size={18} aria-hidden="true" />}
                    {submitting ? "Sending enquiry…" : "Send enquiry"}
                  </button>
                  <p className="book-form__privacy">
                    Enquiries are stored securely and reviewed by the Hitboss SA booking desk.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
