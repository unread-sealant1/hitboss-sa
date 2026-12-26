import type { ReactNode } from "react";
import { assetUrl } from "../lib/api";
import { cx } from "../lib/format";

interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  image?: string;
  /** Small overline note shown on the right, e.g. "25 releases". */
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Editorial page opener used by every interior page. */
export function PageHeader({ eyebrow, title, lead, image, aside, children, className }: PageHeaderProps) {
  return (
    <header className={cx("page-head", className)}>
      {image && (
        <div className="page-head__bg" aria-hidden="true">
          <img src={assetUrl(image)} alt="" loading="eager" decoding="async" />
        </div>
      )}
      <div className="page-head__veil" aria-hidden="true" />
      <div className="container page-head__inner">
        <div className="page-head__top">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            {eyebrow}
          </p>
          {aside && <div className="page-head__aside">{aside}</div>}
        </div>
        <h1 className="page-head__title">{title}</h1>
        {lead && <p className="page-head__lead">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
