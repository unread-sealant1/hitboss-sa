import { AlertCircle, ArrowLeft, CheckCircle2, Mail, MailX } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Spinner } from "../components/Feedback";
import { NewsletterForm } from "../components/NewsletterForm";
import { PageHeader } from "../components/PageHeader";
import { Seo } from "../components/Seo";
import { errorMessage } from "../lib/api";
import { unsubscribeNewsletter } from "../services/public";
import type { UnsubscribeResult } from "../types";

type UnsubState = "idle" | "working" | "done" | "error";

/** Newsletter hub: subscribe form, plus token-based unsubscribe confirmation at /newsletter?token=… */
export function NewsletterPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [state, setState] = useState<UnsubState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UnsubscribeResult | null>(null);

  async function confirmUnsubscribe() {
    if (!token) return;
    setState("working");
    setError(null);
    try {
      const response = await unsubscribeNewsletter(token);
      setResult(response);
      setState("done");
    } catch (err) {
      setError(errorMessage(err, "That unsubscribe link could not be processed."));
      setState("error");
    }
  }

  return (
    <>
      <Seo
        title="Newsletter"
        description="Join the Hitboss SA newsletter for new releases, Lekompo Balcony Mix announcements and upcoming appearances — or manage your subscription."
        image="/assets/images/culture-texture.jpg"
        path="/newsletter"
        noIndex={Boolean(token)}
      />

      <PageHeader
        eyebrow="Newsletter"
        title={
          token ? (
            <>
              MANAGE YOUR <em className="serif-accent">subscription</em>
            </>
          ) : (
            <>
              STAY IN <em className="serif-accent">the loop</em>
            </>
          )
        }
        lead={
          token
            ? "Confirm below to unsubscribe this email address from Hitboss SA newsletter updates."
            : "Release drops, Balcony Mix announcements and upcoming appearances — sent occasionally, never as noise."
        }
      />

      <section className="section newsletter-page">
        <div className="container container--narrow">
          {token ? (
            <div className="unsub-card">
              {state === "done" && result ? (
                <div role="status" aria-live="polite" className="unsub-card__done">
                  <span className="unsub-card__icon" aria-hidden="true">
                    <CheckCircle2 size={32} />
                  </span>
                  <h2 className="display-sm">YOU&apos;RE UNSUBSCRIBED.</h2>
                  <p className="lead">{result.message}</p>
                  <p className="unsub-card__muted">
                    Changed your mind? You can rejoin at any time using the form below.
                  </p>
                  <Link to="/newsletter" className="btn btn--ghost btn--sm">
                    Back to newsletter
                  </Link>
                </div>
              ) : (
                <>
                  <span className="unsub-card__icon unsub-card__icon--muted" aria-hidden="true">
                    <MailX size={30} />
                  </span>
                  <h2 className="display-sm">UNSUBSCRIBE FROM UPDATES?</h2>
                  <p className="lead">
                    You will stop receiving newsletter updates from Hitboss SA at the address linked to this request.
                  </p>
                  {state === "error" && error && (
                    <p className="form-alert" role="alert">
                      <AlertCircle size={16} aria-hidden="true" /> {error}
                    </p>
                  )}
                  <div className="unsub-card__actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={confirmUnsubscribe}
                      disabled={state === "working"}
                    >
                      {state === "working" ? <Spinner size={16} /> : <MailX size={16} aria-hidden="true" />}
                      {state === "working" ? "Unsubscribing…" : "Confirm unsubscribe"}
                    </button>
                    <Link to="/" className="btn btn--ghost">
                      <ArrowLeft size={16} aria-hidden="true" /> Keep my subscription
                    </Link>
                  </div>
                  <p className="unsub-card__muted">
                    If this link was sent to you by mistake, simply close this page — nothing changes until you confirm.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="newsletter-card">
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Join the list
              </p>
              <h2 className="display-md newsletter-card__title">
                THE MOVEMENT, <em className="serif-accent">in your inbox.</em>
              </h2>
              <p className="lead">
                What you&apos;ll hear about: new releases and previews, Lekompo Balcony Mix dates, and upcoming
                appearances.
              </p>
              <NewsletterForm source="newsletter-page" variant="page" />
              <ul className="newsletter-card__points">
                <li>
                  <Mail size={16} aria-hidden="true" /> Occasional updates — only when there is real news to share.
                </li>
                <li>
                  <MailX size={16} aria-hidden="true" /> Unsubscribe at any time with the manage link you receive after
                  subscribing.
                </li>
              </ul>
            </div>
          )}

          {token && state === "done" && (
            <div className="unsub-resubscribe">
              <h3 className="display-sm">OR REJOIN THE LIST</h3>
              <NewsletterForm source="newsletter-page" variant="page" />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
