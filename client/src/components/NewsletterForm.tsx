import { AlertCircle, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError, errorMessage } from "../lib/api";
import { cx } from "../lib/format";
import { subscribeNewsletter } from "../services/public";
import type { SubscribeResult } from "../types";
import { Spinner } from "./Feedback";

interface NewsletterFormProps {
  source?: string;
  variant?: "footer" | "page";
  className?: string;
}

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter subscription form: client validation, consent, honeypot +
 * timing spam protection, duplicate handling and an unsubscribe link.
 */
export function NewsletterForm({ source = "website", variant = "footer", className }: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<SubscribeResult | null>(null);
  const startedAt = useRef(Date.now());
  const inputId = `newsletter-email-${source}`;
  const consentId = `newsletter-consent-${source}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const errors: Record<string, string> = {};
    if (!EMAIL_RX.test(email.trim())) errors.email = "Enter a valid email address.";
    if (!consent) errors.consent = "Please agree to receive updates from Hitboss SA.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      const response = await subscribeNewsletter({
        email: email.trim(),
        consent: true,
        source,
        website,
        startedAt: startedAt.current,
      });
      setResult(response);
    } catch (err) {
      if (err instanceof ApiError && err.errors.length) {
        const map: Record<string, string> = {};
        for (const item of err.errors) map[item.field] = item.message;
        setFieldErrors(map);
      }
      setError(errorMessage(err, "We could not add you to the list right now. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setResult(null);
    setEmail("");
    setConsent(false);
    setError(null);
    setFieldErrors({});
    startedAt.current = Date.now();
  }

  if (result) {
    return (
      <div className={cx("newsletter", `newsletter--${variant}`, "newsletter--done", className)} aria-live="polite">
        <p className="newsletter__status">
          <CheckCircle2 size={18} aria-hidden="true" /> {result.message}
        </p>
        <div className="newsletter__done-actions">
          <Link to={`/newsletter?token=${encodeURIComponent(result.unsubscribeToken)}`} className="text-link">
            Manage or cancel this subscription
          </Link>
          <button type="button" className="text-link text-link--button" onClick={reset}>
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={cx("newsletter", `newsletter--${variant}`, className)} onSubmit={handleSubmit} noValidate>
      <div className="newsletter__row">
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <div className={cx("newsletter__input-wrap", fieldErrors.email && "is-invalid")}>
          <Mail size={17} aria-hidden="true" />
          <input
            id={inputId}
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${inputId}-error` : undefined}
            required
          />
        </div>
        <button type="submit" className="btn btn--primary newsletter__submit" disabled={submitting}>
          {submitting ? <Spinner size={16} /> : <ArrowRight size={16} aria-hidden="true" />}
          {submitting ? "Joining…" : "Join the list"}
        </button>
      </div>

      {/* Honeypot field — hidden from people, tempting to bots. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor={`${inputId}-website`}>Website</label>
        <input
          id={`${inputId}-website`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <label htmlFor={consentId} className={cx("checkbox", fieldErrors.consent && "is-invalid")}>
        <input
          id={consentId}
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          aria-invalid={Boolean(fieldErrors.consent)}
          aria-describedby={fieldErrors.consent ? `${consentId}-error` : undefined}
        />
        <span className="checkbox__box" aria-hidden="true" />
        <span className="checkbox__text">
          I agree to receive occasional news, releases and event updates from Hitboss SA. Unsubscribe at any time.
        </span>
      </label>

      {fieldErrors.email && (
        <p className="field__error" id={`${inputId}-error`}>
          {fieldErrors.email}
        </p>
      )}
      {fieldErrors.consent && (
        <p className="field__error" id={`${consentId}-error`}>
          {fieldErrors.consent}
        </p>
      )}
      {error && (
        <p className="form-alert" role="alert">
          <AlertCircle size={16} aria-hidden="true" /> {error}
        </p>
      )}
    </form>
  );
}
