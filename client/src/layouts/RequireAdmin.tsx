import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Spinner } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";

/** Gate for every /admin route (except the login screen). */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { admin, booting } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <div className="admin-boot" role="status" aria-live="polite">
        <p className="admin-boot__brand">
          HITBOSS <span>SA</span> <em>Studio CMS</em>
        </p>
        <p className="admin-boot__status">
          <Spinner size={16} aria-hidden="true" /> Checking your session…
        </p>
      </div>
    );
  }

  if (!admin) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/admin/login" replace state={{ from: from === "/admin" ? "/admin" : from }} />;
  }

  return <>{children}</>;
}

/** Additional role gate for super-admin-only screens (accounts). */
export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { admin } = useAuth();
  if (admin?.role !== "super_admin") {
    return (
      <div className="ad-forbidden">
        <span className="ad-forbidden__icon" aria-hidden="true">
          <Lock size={22} />
        </span>
        <p className="ad-page-head__eyebrow">Restricted</p>
        <h1 className="ad-page-head__title">Super admin access only</h1>
        <p className="ad-page-head__desc">
          Administrator accounts can only be viewed and managed by a super admin. Your account is signed in as an editor.
        </p>
        <Link to="/admin" className="btn btn--ghost btn--sm">
          Back to overview
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
