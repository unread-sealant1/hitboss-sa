import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "../components/Logo";
import { SocialIcon } from "../components/SocialIcon";
import { useSite } from "../context/SiteContext";
import { useLockBodyScroll } from "../hooks/useLockBodyScroll";
import { NAV_LINKS } from "../lib/constants";
import { cx } from "../lib/format";

const MENU_LINKS = [{ label: "Home", to: "/" }, ...NAV_LINKS, { label: "Book Hitboss", to: "/book" }];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { socials, settings } = useSite();
  useLockBodyScroll(open);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const isHome = location.pathname === "/";
  const transparent = isHome && !scrolled && !open;

  return (
    <>
      <header className={cx("site-header", !transparent && "is-solid", open && "is-open")}>
        <div className="container container--wide site-header__inner">
          <Logo onClick={() => setOpen(false)} />

          <nav className="site-nav" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => cx("site-nav__link", isActive && "is-active")}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="site-header__actions">
            <Link to="/book" className="btn btn--primary btn--sm site-header__cta">
              Book Hitboss
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="site-header__burger"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav className="mobile-menu__nav" aria-label="Mobile">
              {MENU_LINKS.map((link, index) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 + index * 0.045, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <NavLink
                    to={link.to}
                    end={link.to === "/"}
                    className={({ isActive }) => cx("mobile-menu__link", isActive && "is-active")}
                    onClick={() => setOpen(false)}
                  >
                    <span className="mobile-menu__index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="mobile-menu__label">{link.label}</span>
                    <ArrowUpRight size={22} aria-hidden="true" />
                  </NavLink>
                </motion.div>
              ))}
            </nav>

            <div className="mobile-menu__foot">
              <div className="mobile-menu__meta">
                <span>{settings.site.location || "Limpopo, South Africa"}</span>
                {settings.site.bookingEmail && (
                  <a href={`mailto:${settings.site.bookingEmail}`}>{settings.site.bookingEmail}</a>
                )}
              </div>
              <div className="mobile-menu__socials">
                {socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Hitboss SA on ${social.label}`}
                  >
                    <SocialIcon platform={social.platform} size={20} />
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
