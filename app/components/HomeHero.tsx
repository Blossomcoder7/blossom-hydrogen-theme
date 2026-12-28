import { useState } from "react";
import { Link } from "react-router";

import type { HomeHeroData } from "~/lib/home-hero";

export function HomeHero({ hero }: { hero: HomeHeroData }) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const image = hero.image && hero.image.url !== failedImageUrl ? hero.image : null;

  return (
    <section className="px-margin w-full pt-4" aria-labelledby="hero-heading">
      {/* app.css refers to these filters by id. */}
      <svg className="absolute size-0" aria-hidden="true" focusable="false">
        <filter id="liquid-bend" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.018" numOctaves="1" seed="4" />
          <feDisplacementMap
            in="SourceGraphic"
            scale="55"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="0.7" />
        </filter>
        <filter id="liquid-goo" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
        </filter>
      </svg>
      <div className={`liquid-hero ${image ? "text-interactive-text" : "text-on-surface"}`}>
        {image ? (
          <>
            <img
              src={image.url}
              alt={image.altText ?? ""}
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
              fetchPriority="high"
              // An SSR image can fail before hydration attaches onError, so also check on mount.
              ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setFailedImageUrl(image.url);
              }}
              onError={() => setFailedImageUrl(image.url)}
            />
            <div
              className="overlay-medium pointer-events-none absolute inset-0"
              aria-hidden="true"
            />
          </>
        ) : null}
        <h1 id="hero-heading" className="liquid-title">
          {hero.heading}
        </h1>
        <div className="liquid-pool text-interactive-text">
          <div className="liquid-drips" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          {hero.description ? (
            <p className="type-body-lg max-w-prose wrap-anywhere whitespace-pre-line">
              {hero.description}
            </p>
          ) : null}
          <Link to={hero.to} className="liquid-button">
            <span className="liquid-button-shape" aria-hidden="true" />
            <span className="relative">Shop now</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
