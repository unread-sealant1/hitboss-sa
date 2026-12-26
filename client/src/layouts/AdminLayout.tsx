import {
  BookOpen,
  CalendarDays,
  CircleUserRound,
  Disc3,
  ExternalLink,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Milestone,
  Newspaper,
  Settings2,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ADMIN_ROLE_LABELS } from "../lib/constants";
import { cx, initials } from "../lib/format";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  superAdminOnly?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Studio",
    items: [{ to: "/admin", label: "Overview", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Content",
    items: [
      { to: "/admin/music", label: "Music", icon: Disc3 },
      { to: "/admin/productions", label: "Productions", icon: SlidersHorizontal },
      { to: "/admin/collaborators", label: "Collaborators", icon: Users },
      { to: "/admin/events", label: "Events", icon: CalendarDays },
      { to: "/admin/media", label: "Media", icon: Images },
      { to: "/admin/milestones", label: "Milestones", icon: Milestone },
      { to: "/admin/press", label: "Press", icon: Newspaper },
      { to: "/admin/socials", label: "Social links", icon: Share2 },
    ],
  },
  {
    label: "Website",
    items: [
      { to: "/admin/biography", label: "Biography", icon: BookOpen },
      { to: "/admin/settings", label: "Site settings", icon: Settings2 },
    ],
  },
  {
    label: "Audience",
    items: [
      { to: "/admin/bookings", label: "Bookings", icon: Inbox },
      { to: "/admin/subscribers", label: "Subscribers", icon: Mail },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/admin/accounts", label: "Admin accounts", icon: ShieldCheck, superAdminOnly: true },
      { to: "/admin/profile", label: "My profile", icon: CircleUserRound },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export function AdminLayout() {
  const { admin, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  // Close the mobile navigation after every route change.
  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  // Close the mobile navigation on Escape.
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const currentItem =
    [...ALL_ITEMS].sort((a, b) => b.to.length - a.to.length).find((item) => (item.end ? item.to === location.pathname : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`))) ??
    ALL_ITEMS[0];

  function handleSignOut() {
    logout();
    toast.info("You have been signed out.");
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin">
      <a className="skip-link" href="#admin-content">
        Skip to content
      </a>

      <aside id="admin-sidebar" className={cx("admin__sidebar", navOpen && "is-open")} aria-label="Admin navigation">
        <div className="admin__brand">
          <div>
            <p className="admin__brand-word">
              HITBOSS <span>SA</span>
            </p>
            <p className="admin__brand-tag">Studio CMS</p>
          </div>
          <button type="button" className="admin__sidebar-close" onClick={() => setNavOpen(false)} aria-label="Close navigation">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="admin__nav" aria-label="Sections">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((item) => !item.superAdminOnly || admin?.role === "super_admin");
            if (items.length === 0) return null;
            return (
              <div className="admin__nav-group" key={group.label}>
                <p className="admin__nav-label">{group.label}</p>
                <ul>
                  {items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) => cx("admin__nav-link", isActive && "is-active")}
                      >
                        <item.icon size={17} aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="admin__sidebar-foot">
          <a className="admin__site-link" href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" /> View public website
          </a>
          <button type="button" className="admin__signout" onClick={handleSignOut}>
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
          <p className="admin__credit">Developed by CM Software Solutions</p>
        </div>
      </aside>

      {navOpen && <button type="button" className="admin__backdrop" aria-label="Close navigation" onClick={() => setNavOpen(false)} />}

      <div className="admin__main">
        <header className="admin__topbar">
          <div className="admin__topbar-left">
            <button
              type="button"
              className="admin__menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              aria-expanded={navOpen}
              aria-controls="admin-sidebar"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <p className="admin__topbar-title">
              <span className="admin__topbar-root">Studio</span>
              <span aria-hidden="true"> / </span>
              {currentItem?.label ?? "Overview"}
            </p>
          </div>
          <div className="admin__topbar-user">
            <span className="admin__avatar" aria-hidden="true">
              {initials(admin?.name ?? "HB")}
            </span>
            <span className="admin__user-text">
              <span className="admin__user-name">{admin?.name}</span>
              <span className="admin__user-role">{admin ? ADMIN_ROLE_LABELS[admin.role] ?? admin.role : ""}</span>
            </span>
          </div>
        </header>

        <main id="admin-content" className="admin__content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
