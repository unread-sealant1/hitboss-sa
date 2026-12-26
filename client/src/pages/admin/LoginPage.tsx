import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Seo } from "../../components/Seo";
import { Spinner } from "../../components/Feedback";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { errorMessage } from "../../lib/api";

interface LoginLocationState {
  from?: string;
}

export function LoginPage() {
  const { admin, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only allow internal admin destinations after signing in.
  const from = state?.from && state.from.startsWith("/admin") && !state.from.startsWith("/admin/login") ? state.from : "/admin";

  if (admin) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name.split(" ")[0] || user.name}.`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to sign in right now. Please try again."));
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Seo title="Admin sign in" noIndex />
      <div className="admin-login">
        <div className="admin-login__panel" aria-hidden="true">
          <div className="admin-login__bg">
            <img src="/assets/images/artist-hero.jpg" alt="" />
          </div>
          <div className="admin-login__veil" />
          <div className="admin-login__visual">
            <p className="admin-login__brand">
              HITBOSS <span>SA</span>
            </p>
            <div>
              <p className="admin-login__kicker">Studio CMS</p>
              <p className="admin-login__tagline">
                The sound. <em>The culture.</em> The movement.
              </p>
              <p className="admin-login__visual-note">
                Manage releases, productions, events, media, bookings and newsletter subscribers from one place.
              </p>
            </div>
            <p className="admin-login__credit">Developed by CM Software Solutions</p>
          </div>
        </div>

        <div className="admin-login__form-side">
          <div className="admin-login__card">
            <p className="admin-login__mobile-brand">
              HITBOSS <span>SA</span> <em>Studio CMS</em>
            </p>
            <div className="admin-login__head">
              <span className="admin-login__icon" aria-hidden="true">
                <Lock size={20} />
              </span>
              <h1 className="admin-login__title">Admin sign in</h1>
              <p className="admin-login__desc">
                This area is for authorised Hitboss SA administrators only. Sign in with the account provided by the site
                owner.
              </p>
            </div>

            <form className="admin-login__form" onSubmit={handleSubmit} noValidate>
              {error && (
                <div className="form-alert" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="field">
                <label className="field__label" htmlFor="admin-email">
                  Email address
                </label>
                <input
                  id="admin-email"
                  className="input"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  autoFocus
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="admin-password">
                  Password
                </label>
                <div className="admin-login__password">
                  <input
                    id="admin-password"
                    className="input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Your password"
                    required
                  />
                  <button
                    type="button"
                    className="admin-login__toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn--primary btn--block admin-login__submit" disabled={submitting}>
                {submitting ? <Spinner size={17} aria-hidden="true" /> : <LogIn size={17} aria-hidden="true" />}
                {submitting ? "Signing in…" : "Sign in to Studio CMS"}
              </button>
            </form>

            <p className="admin-login__hint">
              Sessions are kept for this browser tab only and end when you sign out or close the tab. Repeated failed
              attempts are rate limited.
            </p>

            <Link to="/" className="text-link admin-login__back">
              <ArrowLeft size={15} aria-hidden="true" /> Back to the public website
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
