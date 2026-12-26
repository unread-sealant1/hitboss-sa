import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/Seo";

/** 404 page in the site's editorial voice. */
export function NotFoundPage() {
  return (
    <>
      <Seo title="Page not found" noIndex />
      <section className="section not-found">
        <div className="container not-found__inner">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            Error 404
          </p>
          <p className="not-found__code display-xl" aria-hidden="true">
            4<span className="serif-accent">0</span>4
          </p>
          <h1 className="display-md not-found__title">
            THIS PAGE ISN&apos;T <em className="serif-accent">on the setlist.</em>
          </h1>
          <p className="lead not-found__text">
            The link may be out of date, or the page may have moved. Try the catalogue, or head back to the home page.
          </p>
          <div className="not-found__actions">
            <Link to="/" className="btn btn--primary">
              <ArrowLeft size={16} aria-hidden="true" /> Back to home
            </Link>
            <Link to="/music" className="btn btn--ghost">
              Explore the music <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <nav className="not-found__links" aria-label="Useful pages">
            <Link to="/about">About</Link>
            <Link to="/productions">Productions</Link>
            <Link to="/events">Events</Link>
            <Link to="/media">Media</Link>
            <Link to="/lekompo-balcony-mix">Balcony Mix</Link>
            <Link to="/book">Bookings</Link>
          </nav>
        </div>
      </section>
    </>
  );
}
