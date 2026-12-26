import { Link } from "react-router-dom";
import { cx } from "../lib/format";

interface LogoProps {
  className?: string;
  onClick?: () => void;
}

/** Typographic wordmark — HITBOSS in Anton with a crimson SA lockup. */
export function Logo({ className, onClick }: LogoProps) {
  return (
    <Link to="/" className={cx("logo", className)} aria-label="Hitboss SA — home" onClick={onClick}>
      <span className="logo__word">HITBOSS</span>
      <span className="logo__sa">SA</span>
      <span className="logo__dot" aria-hidden="true" />
    </Link>
  );
}
