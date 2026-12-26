import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PageLoader } from "./components/Feedback";
import { PublicLayout } from "./layouts/PublicLayout";
import { RequireAdmin, RequireSuperAdmin } from "./layouts/RequireAdmin";
import { AboutPage } from "./pages/AboutPage";
import { BalconyMixPage } from "./pages/BalconyMixPage";
import { BookPage } from "./pages/BookPage";
import { EventsPage } from "./pages/EventsPage";
import { HomePage } from "./pages/home/HomePage";
import { MediaPage } from "./pages/MediaPage";
import { MusicPage } from "./pages/MusicPage";
import { NewsletterPage } from "./pages/NewsletterPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProductionsPage } from "./pages/ProductionsPage";
import { ReleaseDetailPage } from "./pages/ReleaseDetailPage";
import type { ResourceKey } from "./types";

/* -------------------------------------------------------------------------- */
/*  Admin area is code-split so the public site stays lean for mobile traffic */
/* -------------------------------------------------------------------------- */

const AdminLayout = lazy(() => import("./layouts/AdminLayout").then((m) => ({ default: m.AdminLayout })));
const LoginPage = lazy(() => import("./pages/admin/LoginPage").then((m) => ({ default: m.LoginPage })));
const OverviewPage = lazy(() => import("./pages/admin/OverviewPage").then((m) => ({ default: m.OverviewPage })));
const BookingsPage = lazy(() => import("./pages/admin/BookingsPage").then((m) => ({ default: m.BookingsPage })));
const SubscribersPage = lazy(() => import("./pages/admin/SubscribersPage").then((m) => ({ default: m.SubscribersPage })));
const BiographyPage = lazy(() => import("./pages/admin/BiographyPage").then((m) => ({ default: m.BiographyPage })));
const SettingsPage = lazy(() => import("./pages/admin/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const AccountsPage = lazy(() => import("./pages/admin/AccountsPage").then((m) => ({ default: m.AccountsPage })));
const ProfilePage = lazy(() => import("./pages/admin/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const ResourceManager = lazy(() =>
  import("./components/admin/ResourceManager").then((m) => ({ default: m.ResourceManager }))
);

function AdminSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="admin-boot" role="status" aria-live="polite">
          <p className="admin-boot__brand">
            HITBOSS <span>SA</span> <em>Studio CMS</em>
          </p>
          <PageLoader label="Loading Studio CMS" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function ResourcePage({ resource }: { resource: ResourceKey }) {
  return <ResourceManager resource={resource} />;
}

export function App() {
  return (
    <Routes>
      {/* ------------------------------ Public site ----------------------------- */}
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="music" element={<MusicPage />} />
        <Route path="music/:slug" element={<ReleaseDetailPage />} />
        <Route path="productions" element={<ProductionsPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="media" element={<MediaPage />} />
        <Route path="lekompo-balcony-mix" element={<BalconyMixPage />} />
        <Route path="book" element={<BookPage />} />
        <Route path="newsletter" element={<NewsletterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* ------------------------------ Studio CMS ------------------------------ */}
      <Route
        path="/admin/login"
        element={
          <AdminSuspense>
            <LoginPage />
          </AdminSuspense>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminSuspense>
              <AdminLayout />
            </AdminSuspense>
          </RequireAdmin>
        }
      >
        <Route
          index
          element={
            <AdminSuspense>
              <OverviewPage />
            </AdminSuspense>
          }
        />
        {(
          ["music", "productions", "collaborators", "events", "media", "milestones", "press", "socials"] as ResourceKey[]
        ).map((resource) => (
          <Route
            key={resource}
            path={resource}
            element={
              <AdminSuspense>
                <ResourcePage resource={resource} />
              </AdminSuspense>
            }
          />
        ))}
        <Route
          path="biography"
          element={
            <AdminSuspense>
              <BiographyPage />
            </AdminSuspense>
          }
        />
        <Route
          path="bookings"
          element={
            <AdminSuspense>
              <BookingsPage />
            </AdminSuspense>
          }
        />
        <Route
          path="subscribers"
          element={
            <AdminSuspense>
              <SubscribersPage />
            </AdminSuspense>
          }
        />
        <Route
          path="settings"
          element={
            <AdminSuspense>
              <SettingsPage />
            </AdminSuspense>
          }
        />
        <Route
          path="accounts"
          element={
            <RequireSuperAdmin>
              <AdminSuspense>
                <AccountsPage />
              </AdminSuspense>
            </RequireSuperAdmin>
          }
        />
        <Route
          path="profile"
          element={
            <AdminSuspense>
              <ProfilePage />
            </AdminSuspense>
          }
        />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
