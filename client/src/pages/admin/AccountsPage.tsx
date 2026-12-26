import {
  AlertCircle,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ErrorState, Skeleton, Spinner } from "../../components/Feedback";
import { AdminFormField, AdminNotice, AdminPageHead, ConfirmDialog, Drawer, Pill } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { toFieldErrors } from "../../lib/admin";
import { ApiError, errorMessage } from "../../lib/api";
import { ADMIN_ROLE_LABELS } from "../../lib/constants";
import { cx, formatDateTime, initials } from "../../lib/format";
import { createAccount, deleteAccount, listAccounts, updateAccount } from "../../services/admin";
import type { AdminAccount, AdminRole } from "../../types";

type EditorMode = "create" | "edit";

interface AccountForm {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
  isActive: boolean;
}

const EMPTY_FORM: AccountForm = { name: "", email: "", password: "", role: "editor", isActive: true };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(password)) return "Password must include at least one letter.";
  if (!/[0-9]/.test(password)) return "Password must include at least one number.";
  return null;
}

function AccountsSkeleton() {
  return (
    <div className="ad-table-skeleton" role="status" aria-label="Loading administrator accounts">
      {Array.from({ length: 3 }).map((_, row) => (
        <div className="ad-table-skeleton__row ad-table-skeleton__row--wide" key={row}>
          <div className="ad-table-skeleton__stack">
            <Skeleton className="ad-table-skeleton__title" />
            <Skeleton className="ad-table-skeleton__sub" />
          </div>
          <Skeleton className="ad-table-skeleton__cell" />
          <Skeleton className="ad-table-skeleton__cell" />
        </div>
      ))}
    </div>
  );
}

export function AccountsPage() {
  const { token, admin, refreshMe } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync<AdminAccount[]>((signal) => listAccounts(token ?? "", signal), [token]);

  /* ------------------------------ Editor state ----------------------------- */

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<EditorMode>("create");
  const [editing, setEditing] = useState<AdminAccount | null>(null);
  const [form, setForm] = useState<AccountForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isSelf = Boolean(editing && admin && editing.id === admin.id);

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data].sort((a, b) => {
      if (a.id === admin?.id) return -1;
      if (b.id === admin?.id) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [data, admin?.id]);

  function openCreate() {
    setMode("create");
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError(null);
    setDirty(false);
    setOpen(true);
  }

  function openEdit(account: AdminAccount) {
    setMode("edit");
    setEditing(account);
    setForm({
      name: account.name,
      email: account.email,
      password: "",
      role: account.role,
      isActive: account.isActive,
    });
    setErrors({});
    setFormError(null);
    setDirty(false);
    setOpen(true);
  }

  function requestClose() {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else setOpen(false);
  }

  function patch(partial: Partial<AccountForm>) {
    setForm((prev) => ({ ...prev, ...partial }));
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
    if (saving) return;

    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = "Name is required.";
    if (!form.email.trim()) nextErrors.email = "Email address is required.";
    else if (!EMAIL_RE.test(form.email.trim())) nextErrors.email = "Enter a valid email address.";
    if (mode === "create" || form.password.length > 0) {
      const passwordProblem = validatePassword(form.password);
      if (passwordProblem) nextErrors.password = passwordProblem;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Please check the highlighted fields.");
      return;
    }

    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      if (mode === "create") {
        await createAccount(token ?? "", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        });
        toast.success(`${form.name.trim()} can now sign in to Studio CMS.`);
      } else if (editing) {
        const payload: Parameters<typeof updateAccount>[2] = {
          name: form.name.trim(),
          email: form.email.trim(),
        };
        if (form.password) payload.password = form.password;
        // The UI locks these for your own account; the server enforces the same rule.
        if (!isSelf) {
          payload.role = form.role;
          payload.isActive = form.isActive;
        }
        await updateAccount(token ?? "", editing.id, payload);
        if (isSelf) await refreshMe();
        toast.success("Administrator account updated.");
      }
      setDirty(false);
      setOpen(false);
      reload();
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

  /* ------------------------------ Delete state ----------------------------- */

  const [deleteTarget, setDeleteTarget] = useState<AdminAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteAccount(token ?? "", deleteTarget.id);
      toast.success(`${deleteTarget.name}’s account was deleted.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Unable to delete this account."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = data?.filter((account) => account.isActive).length ?? 0;
  const superAdminCount = data?.filter((account) => account.role === "super_admin" && account.isActive).length ?? 0;

  return (
    <div className="ad-page">
      <Seo title="Admin accounts" noIndex />
      <AdminPageHead
        eyebrow="Account"
        title="Admin accounts"
        description="Who can sign in to Studio CMS. Super admins manage everything including accounts; editors manage content, bookings and subscribers but cannot delete records."
        actions={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={reload} disabled={loading}>
              <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" /> Refresh
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
              <UserPlus size={16} aria-hidden="true" /> New account
            </button>
          </>
        }
      />

      <div className="ad-notice ad-notice--info">
        <ShieldCheck size={16} aria-hidden="true" />
        <p>
          <strong>Protect access to the website.</strong> Use a unique password of at least 8 characters with letters and
          numbers, give editor access to anyone who only needs to manage content, and remove accounts as soon as someone no
          longer needs access. You cannot delete, deactivate or change the role of your own account.
        </p>
      </div>

      <section className="ad-panel" aria-label="Administrator accounts">
        <div className="ad-panel__head">
          <p className="ad-panel__count">
            {data
              ? `${data.length} ${data.length === 1 ? "account" : "accounts"} · ${activeCount} active · ${superAdminCount} active super ${superAdminCount === 1 ? "admin" : "admins"}`
              : "Loading…"}
          </p>
          <button type="button" className="icon-btn icon-btn--sm" onClick={reload} disabled={loading} aria-label="Refresh accounts">
            <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" />
          </button>
        </div>

        {error && !data ? (
          <ErrorState title="Unable to load accounts" message={error} onRetry={reload} />
        ) : !data ? (
          <AccountsSkeleton />
        ) : (
          <div className={cx("admin-table-wrap", loading && "is-refreshing")}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Administrator</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="ad-col-optional">
                    Last sign-in
                  </th>
                  <th scope="col" className="ad-col-actions">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((account) => {
                  const self = account.id === admin?.id;
                  return (
                    <tr key={account.id} className="admin-table__row" onClick={() => openEdit(account)}>
                      <td>
                        <div className="ad-cell-main">
                          <span className={cx("ad-avatar", self && "ad-avatar--self")} aria-hidden="true">
                            {initials(account.name)}
                          </span>
                          <span className="ad-cell-stack">
                            <span className="ad-cell-title">
                              {account.name}
                              {self && <span className="ad-you"> (you)</span>}
                            </span>
                            <span className="ad-cell-sub ad-cell-title--email">{account.email}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <Pill tone={account.role === "super_admin" ? "crimson" : "muted"}>
                          {ADMIN_ROLE_LABELS[account.role] ?? account.role}
                        </Pill>
                      </td>
                      <td>
                        {account.isActive ? <Pill tone="success">Active</Pill> : <Pill tone="warning">Deactivated</Pill>}
                      </td>
                      <td className="ad-col-optional">
                        <span className="ad-mono">{account.lastLoginAt ? formatDateTime(account.lastLoginAt) : "Never"}</span>
                      </td>
                      <td className="ad-col-actions">
                        <div className="ad-row-actions">
                          <button
                            type="button"
                            className="ad-iconbtn"
                            onClick={(event) => {
                              event.stopPropagation();
                              openEdit(account);
                            }}
                            aria-label={`Edit ${account.name}`}
                            title="Edit account"
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          {!self && (
                            <button
                              type="button"
                              className="ad-iconbtn ad-iconbtn--danger"
                              onClick={(event) => {
                                event.stopPropagation();
                                setDeleteTarget(account);
                              }}
                              aria-label={`Delete ${account.name}`}
                              title="Delete account"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer
        open={open}
        onClose={requestClose}
        eyebrow={`Admin accounts · ${mode === "create" ? "New" : "Editing"}`}
        title={mode === "create" ? "New administrator account" : editing?.name ?? "Account"}
        subtitle={
          mode === "create"
            ? "They will be able to sign in immediately with the password you set here."
            : "Changes take effect the next time this account signs in or makes a request."
        }
        footer={
          <div className="ad-drawer__foot-actions ad-drawer__foot-actions--end">
            <button type="button" className="btn btn--ghost btn--sm" onClick={requestClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="account-form" className="btn btn--primary btn--sm" disabled={saving}>
              {saving ? <Spinner size={15} aria-hidden="true" /> : mode === "create" ? <Plus size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? "Saving…" : mode === "create" ? "Create account" : "Save changes"}
            </button>
          </div>
        }
      >
        <form id="account-form" className="ad-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          {isSelf && mode === "edit" && (
            <AdminNotice tone="info">
              <AlertCircle size={15} aria-hidden="true" />
              <p>This is your own account. You can update your name, email and password here, but not your role or active status.</p>
            </AdminNotice>
          )}

          <div className="ad-form__grid">
            <AdminFormField label="Full name" htmlFor="account-name" required error={errors.name} full>
              <input
                id="account-name"
                className="input"
                type="text"
                value={form.name}
                autoComplete="off"
                onChange={(event) => patch({ name: event.target.value })}
                aria-invalid={Boolean(errors.name) || undefined}
              />
            </AdminFormField>

            <AdminFormField label="Email address" htmlFor="account-email" required error={errors.email} full hint="Used to sign in. Stored in lowercase.">
              <input
                id="account-email"
                className="input"
                type="email"
                value={form.email}
                autoComplete="off"
                onChange={(event) => patch({ email: event.target.value })}
                aria-invalid={Boolean(errors.email) || undefined}
              />
            </AdminFormField>

            <AdminFormField
              label={mode === "create" ? "Password" : "New password"}
              htmlFor="account-password"
              required={mode === "create"}
              optional={mode === "edit"}
              error={errors.password}
              full
              hint={
                mode === "create"
                  ? "At least 8 characters, including a letter and a number."
                  : "Leave blank to keep the current password. Otherwise at least 8 characters with a letter and a number."
              }
            >
              <input
                id="account-password"
                className="input"
                type="password"
                value={form.password}
                autoComplete="new-password"
                placeholder={mode === "create" ? "Set a strong password" : "Leave blank to keep current password"}
                onChange={(event) => patch({ password: event.target.value })}
                aria-invalid={Boolean(errors.password) || undefined}
              />
            </AdminFormField>

            <AdminFormField
              label="Role"
              htmlFor="account-role"
              error={errors.role}
              hint={
                isSelf
                  ? "You cannot change your own role."
                  : "Super admins manage everything, including accounts and deletions. Editors manage content, bookings and subscribers."
              }
            >
              <select
                id="account-role"
                className="select"
                value={form.role}
                disabled={isSelf}
                onChange={(event) => patch({ role: event.target.value as AdminRole })}
              >
                <option value="editor">Editor</option>
                <option value="super_admin">Super admin</option>
              </select>
            </AdminFormField>

            <div className="field af-field field--full">
              <span className="field__label" id="account-active-label">
                Account status
              </span>
              <label className={cx("af-switch", isSelf && "is-disabled")} htmlFor="account-active">
                <input
                  id="account-active"
                  type="checkbox"
                  checked={form.isActive}
                  disabled={isSelf}
                  aria-describedby="account-active-help"
                  onChange={(event) => patch({ isActive: event.target.checked })}
                />
                <span className="af-switch__track" aria-hidden="true">
                  <span className="af-switch__thumb" />
                </span>
                <span className="af-switch__text">
                  <span className="af-switch__label">{form.isActive ? "Active — can sign in" : "Deactivated — sign-in blocked"}</span>
                </span>
              </label>
              <p className="field__hint" id="account-active-help">
                {isSelf
                  ? "You cannot deactivate your own account."
                  : "Deactivated accounts keep their data but cannot sign in. At least one active super admin must always remain."}
              </p>
            </div>
          </div>

          {mode === "edit" && editing && (
            <div className="ad-detail__stamp ad-form__stamp">
              <KeyRound size={14} aria-hidden="true" />
              {editing.lastLoginAt ? (
                <span>
                  Last signed in {formatDateTime(editing.lastLoginAt)}
                  {editing.createdAt ? ` · Created ${formatDateTime(editing.createdAt)}` : ""}
                </span>
              ) : (
                <span>This account has not signed in yet.</span>
              )}
            </div>
          )}
        </form>
      </Drawer>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard unsaved changes?"
        message="Your changes to this account have not been saved."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          setDirty(false);
          setOpen(false);
        }}
        onCancel={() => setConfirmDiscard(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this administrator account?"
        message={
          <>
            <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email}) will lose access immediately and the account will be
            permanently removed. This cannot be undone.
          </>
        }
        confirmLabel="Delete account"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
