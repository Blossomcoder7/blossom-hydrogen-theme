import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";
import type { HomeHeroData } from "~/lib/home-hero";

const WORDMARK = ["Blossom", "Products"];
const WORDPARA = "Blossom Products is a demo storefront built with Hydrogen and Tailwind CSS. It showcases the capabilities of Shopify's Hydrogen framework and provides a starting point for building custom storefronts.";

export function HomeHero({ hero }: { hero: HomeHeroData }) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const image = hero.image && hero.image.url !== failedImageUrl ? hero.image : null;
  const reduceMotion = useReducedMotion();

  return (
    <section className="px-margin w-full pt-6" aria-labelledby="hero-heading">
      <h1 id="hero-heading" className="bloom-wordmark" aria-label={WORDMARK.join(" ")}>
        {WORDMARK.map((word, line) => (
          <span key={word} className="bloom-wordmark-line" aria-hidden="true">
            {[...word].map((letter, i) => (
              <motion.span
                key={i}
                className="bloom-letter"
                initial={reduceMotion ? false : { y: "105%", rotate: 8 }}
                animate={{ y: "0%", rotate: 0 }}
                transition={{
                  delay: 0.15 + (line * word.length + i) * 0.035,
                  duration: 0.9,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {letter}
              </motion.span>
            ))}
          </span>
        ))}
      </h1>
<p className="type-body-lg text-on-surface-secondary mt-2 wrap-anywhere whitespace-pre-line blossom_call_para">
  <motion.span
    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.8, duration: 10, ease: [0.22, 1, 0.36, 1] }}
  >
    {WORDPARA}
  </motion.span>
</p>
        
      <motion.div
        className="mt-8 mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 10, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="max-w-prose">
          <p className="type-heading-xl">{hero.heading}</p>
          
          {hero.description ? (
            <p className="type-body-lg text-on-surface-secondary mt-2 wrap-anywhere whitespace-pre-line">
              {hero.description}
            </p>
          ) : null}
        </div>
        <Link
          to={hero.to}
          className="rounded-button button-primary focus-visible:outline-accent inline-flex h-12 shrink-0 items-center justify-center px-7 text-sm font-medium no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-[0.97]"
        >
          <ButtonMetal />
          Shop the collection
        </Link>
      </motion.div>

      {image ? (
        <div className="bloom-frame" data-bloom-frame>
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
        </div>
      ) : null}
    </section>
  );
}
