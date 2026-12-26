import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { assetUrl } from "../lib/api";
import { cx, initials } from "../lib/format";

interface SmartImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> {
  src?: string | null;
  alt: string;
  /** Label used by the generated placeholder when no image exists. */
  fallbackLabel?: string;
  /** Skip lazy loading (hero / above-the-fold imagery). */
  eager?: boolean;
  imgClassName?: string;
}

/**
 * Image wrapper that resolves stored asset paths and degrades gracefully to a
 * branded typographic placeholder when artwork is missing or fails to load.
 */
export function SmartImage({ src, alt, fallbackLabel, eager = false, className, imgClassName, ...rest }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = assetUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <span className={cx("smart-fallback", className)} role="img" aria-label={alt}>
        <span className="smart-fallback__mark" aria-hidden="true">
          {initials(fallbackLabel || alt || "Hitboss SA")}
        </span>
        <span className="smart-fallback__stripes" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      {...rest}
      src={resolved}
      alt={alt}
      className={cx("smart-image", className, imgClassName)}
      loading={eager ? "eager" : rest.loading ?? "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
