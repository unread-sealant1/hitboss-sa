import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { NewsletterForm } from "../components/NewsletterForm";
import { useSite } from "../context/SiteContext";
import { FOOTER_EXPLORE_LINKS } from "../lib/constants";

export function Footer() {
  const { settings, socials } = useSite();
  const { site } = settings;
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" id="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__newsletter">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Newsletter
            </p>
            <h2 className="site-footer__title">
              JOIN THE <em className="serif-accent">movement.</em>
            </h2>
            <p className="site-footer__sub">
              Release drops, Balcony Mix announcements and appearances — sent to your inbox, never to your spam folder.
            </p>
            <NewsletterForm source="footer" variant="footer" />
          </div>

          <div className="site-footer__cols">
            <div className="site-footer__col">
              <h3 className="site-footer__col-title">Explore</h3>
              <ul>
                {FOOTER_EXPLORE_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="site-footer__col">
              <h3 className="site-footer__col-title">Follow</h3>
              <ul>
                {socials.map((social) => (
                  <li key={social.id}>
                    <a href={social.url} target="_blank" rel="noopener noreferrer">
                      {social.label}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="site-footer__col">
              <h3 className="site-footer__col-title">Bookings</h3>
              <ul>
                <li>
                  <Link to="/book">Booking &amp; enquiries</Link>
                </li>
                <li>
                  <Link to="/newsletter">Manage newsletter</Link>
                </li>
                {site.bookingEmail && (
                  <li>
                    <a href={`mailto:${site.bookingEmail}`}>{site.bookingEmail}</a>
                  </li>
                )}
                {site.location && <li className="site-footer__plain">{site.location}</li>}
              </ul>
            </div>
          </div>
        </div>

        <div className="site-footer__wordmark" aria-hidden="true">
          <span>HITBOSS</span>
          <span className="site-footer__wordmark-sa">SA</span>
        </div>

        <div className="site-footer__bottom">
          <p>
            © {year} {site.brandName || "Hitboss SA"}. All rights reserved.
          </p>
          <p className="site-footer__credit">
            {site.creditUrl ? (
              <a href={site.creditUrl} target="_blank" rel="noopener noreferrer">
                {site.credit || "Developed by CM Software Solutions"}
              </a>
            ) : (
              site.credit || "Developed by CM Software Solutions"
            )}
          </p>
          <Link to="/admin/login" className="site-footer__admin">
            Content studio
          </Link>
        </div>
      </div>
    </footer>
  );
}
