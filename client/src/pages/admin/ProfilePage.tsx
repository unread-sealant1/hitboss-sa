import { AlertCircle, CircleUserRound, Eye, EyeOff, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AdminFormField, AdminNotice, AdminPageHead, Pill } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { Spinner } from "../../components/Feedback";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { toFieldErrors } from "../../lib/admin";
import { ApiError, errorMessage } from "../../lib/api";
import { ADMIN_ROLE_LABELS } from "../../lib/constants";
import { formatDateTime, initials } from "../../lib/format";
import { updateMe } from "../../services/admin";

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(password)) return "Password must include at least one letter.";
  if (!/[0-9]/.test(password)) return "Password must include at least one number.";
  return null;
}

export function ProfilePage() {
  const { admin, token, refreshMe } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(admin?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!admin) return null;

  const nameChanged = name.trim() !== admin.name;
  const passwordChanging = newPassword.length > 0 || confirmPassword.length > 0 || currentPassword.length > 0;
  const dirty = nameChanged || passwordChanging;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    if (!trimmedName) nextErrors.name = "Name is required.";

    const wantsPasswordChange = newPassword.length > 0 || confirmPassword.length > 0;
    if (wantsPasswordChange) {
      if (!currentPassword) nextErrors.currentPassword = "Enter your current password to set a new one.";
      const passwordProblem = validatePassword(newPassword);
      if (passwordProblem) nextErrors.newPassword = passwordProblem;
      else if (newPassword !== confirmPassword) nextErrors.confirmPassword = "The new passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Please check the highlighted fields.");
      return;
    }

    if (!dirty) return;

    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const payload: Parameters<typeof updateMe>[1] = {};
      if (nameChanged) payload.name = trimmedName;
      if (wantsPasswordChange) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const updated = await updateMe(token ?? "", payload);
      await refreshMe();
      setName(updated.name);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(wantsPasswordChange ? "Profile and password updated." : "Profile updated.");
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = toFieldErrors(err.errors);
        setErrors(mapped);
        setFormError(err.errors.length > 0 ? "Please check the highlighted fields and try again." : err.message);
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ad-page ad-page--form">
      <Seo title="My profile" noIndex />
      <AdminPageHead
        eyebrow="Account"
        title="My profile"
        description="Your administrator details and password. Your email address is used to sign in and can only be changed by a super admin from the Admin accounts page."
      />

      <div className="ad-profile">
        <aside className="ad-panel ad-profile__card" aria-label="Account summary">
          <div className="ad-profile__identity">
            <span className="ad-profile__avatar" aria-hidden="true">
              {initials(admin.name)}
            </span>
            <div>
              <p className="ad-profile__name">{admin.name}</p>
              <p className="ad-profile__email">{admin.email}</p>
            </div>
          </div>
          <div className="ad-profile__pills">
            <Pill tone={admin.role === "super_admin" ? "crimson" : "muted"}>{ADMIN_ROLE_LABELS[admin.role] ?? admin.role}</Pill>
            {admin.isActive ? <Pill tone="success">Active</Pill> : <Pill tone="warning">Deactivated</Pill>}
          </div>
          <dl className="ad-profile__facts">
            <div>
              <dt>Role</dt>
              <dd>
                {admin.role === "super_admin"
                  ? "Full access, including accounts, settings and deletions."
                  : "Manage content, bookings and subscribers. Deletions and accounts are restricted."}
              </dd>
            </div>
            <div>
              <dt>Last sign-in</dt>
              <dd>{formatDateTime(admin.lastLoginAt)}</dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd>Stored in this browser tab only. Signing out or closing the tab ends the session.</dd>
            </div>
          </dl>
          <AdminNotice tone="info">
            <ShieldCheck size={15} aria-hidden="true" />
            <p>Never share your sign-in details. Use a unique password that you do not use on any other website.</p>
          </AdminNotice>
        </aside>

        <form className="ad-form ad-form--page ad-profile__form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="ad-panel ad-panel--form" aria-labelledby="profile-details">
            <div className="ad-panel__head ad-panel__head--form">
              <div>
                <h2 id="profile-details" className="ad-panel__title">
                  Your details
                </h2>
                <p className="ad-panel__desc">The name shown in the top bar and on your activity.</p>
              </div>
              <UserRound size={18} aria-hidden="true" className="ad-panel__icon" />
            </div>
            <div className="ad-form__grid">
              <AdminFormField label="Full name" htmlFor="profile-name" required error={errors.name} full>
                <input
                  id="profile-name"
                  className="input"
                  type="text"
                  value={name}
                  autoComplete="name"
                  onChange={(event) => {
                    setName(event.target.value);
                    setFormError(null);
                    setErrors((prev) => {
                      if (!prev.name) return prev;
                      const next = { ...prev };
                      delete next.name;
                      return next;
                    });
                  }}
                  aria-invalid={Boolean(errors.name) || undefined}
                />
              </AdminFormField>
              <AdminFormField label="Email address" htmlFor="profile-email" full hint="Contact a super admin if this needs to change.">
                <input id="profile-email" className="input" type="email" value={admin.email} readOnly disabled />
              </AdminFormField>
            </div>
          </section>

          <section className="ad-panel ad-panel--form" aria-labelledby="profile-password">
            <div className="ad-panel__head ad-panel__head--form">
              <div>
                <h2 id="profile-password" className="ad-panel__title">
                  Change password
                </h2>
                <p className="ad-panel__desc">
                  Leave these fields empty to keep your current password. Changing it signs out other sessions the next time
                  they make a request.
                </p>
              </div>
              <KeyRound size={18} aria-hidden="true" className="ad-panel__icon" />
            </div>

            <div className="ad-form__grid">
              <AdminFormField
                label="Current password"
                htmlFor="profile-current-password"
                full
                error={errors.currentPassword}
                hint="Required only when setting a new password."
              >
                <input
                  id="profile-current-password"
                  className="input"
                  type={showPasswords ? "text" : "password"}
                  value={currentPassword}
                  autoComplete="current-password"
                  onChange={(event) => {
                    setCurrentPassword(event.target.value);
                    setFormError(null);
                    setErrors((prev) => {
                      if (!prev.currentPassword) return prev;
                      const next = { ...prev };
                      delete next.currentPassword;
                      return next;
                    });
                  }}
                  aria-invalid={Boolean(errors.currentPassword) || undefined}
                />
              </AdminFormField>

              <AdminFormField
                label="New password"
                htmlFor="profile-new-password"
                error={errors.newPassword}
                hint="At least 8 characters, including a letter and a number."
              >
                <input
                  id="profile-new-password"
                  className="input"
                  type={showPasswords ? "text" : "password"}
                  value={newPassword}
                  autoComplete="new-password"
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setFormError(null);
                    setErrors((prev) => {
                      if (!prev.newPassword) return prev;
                      const next = { ...prev };
                      delete next.newPassword;
                      return next;
                    });
                  }}
                  aria-invalid={Boolean(errors.newPassword) || undefined}
                />
              </AdminFormField>

              <AdminFormField label="Confirm new password" htmlFor="profile-confirm-password" error={errors.confirmPassword}>
                <input
                  id="profile-confirm-password"
                  className="input"
                  type={showPasswords ? "text" : "password"}
                  value={confirmPassword}
                  autoComplete="new-password"
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setFormError(null);
                    setErrors((prev) => {
                      if (!prev.confirmPassword) return prev;
                      const next = { ...prev };
                      delete next.confirmPassword;
                      return next;
                    });
                  }}
                  aria-invalid={Boolean(errors.confirmPassword) || undefined}
                />
              </AdminFormField>

              <div className="field field--full">
                <button
                  type="button"
                  className="text-link text-link--button ad-show-passwords"
                  onClick={() => setShowPasswords((value) => !value)}
                  aria-pressed={showPasswords}
                >
                  {showPasswords ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                  {showPasswords ? "Hide passwords" : "Show passwords"}
                </button>
              </div>
            </div>
          </section>

          <div className="ad-form__actions ad-form__actions--sticky">
            <AdminNotice tone={dirty ? "warning" : "info"}>
              {dirty ? "You have unsaved changes." : "Everything is up to date."}
            </AdminNotice>
            <button type="submit" className="btn btn--primary" disabled={!dirty || saving}>
              {saving ? <Spinner size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>

          <p className="ad-form__footnote">
            <CircleUserRound size={14} aria-hidden="true" /> Signed in as {admin.email}
          </p>
        </form>
      </div>
    </div>
  );
}
