import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";

const files = import.meta.glob<string>("../assets/banner/*.{webp,avif,jpg,jpeg,png}", {
  eager: true,
  import: "default",
  query: "?url",
});

type Slide = { desktop?: string; mobile?: string };

/** Pairs desktop-1 with mobile-1 and so on, in number order. */
function slidesFromFiles(): Slide[] {
  const byNumber = new Map<number, Slide>();
  for (const [path, url] of Object.entries(files)) {
    const [, size, number] = /\/(desktop|mobile)-?(\d*)\.\w+$/.exec(path) ?? [];
    if (!size) continue;
    byNumber.set(Number(number), { ...byNumber.get(Number(number)), [size]: url });
  }
  return [...byNumber].sort(([a], [b]) => a - b).map(([, slide]) => slide);
}

const found = slidesFromFiles();
// A single image slides in over itself, so the banner moves before the others are added.
const slides = found.length === 1 ? [...found, ...found] : found;

const SLIDE_MS = 8000;
// Each slide is a stack of copies that arrive one after another, leaving strips along its edge.
const COPIES = [0, 1, 2, 3];

/** Full-screen homepage banner. Its slides are the files in app/assets/banner. */
export function Banner() {
  const stage = useRef<HTMLDivElement>(null);
  const [{ current, previous }, setShown] = useState({ current: 0, previous: -1 });
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const timer = setInterval(() => {
      const next = (current + 1) % slides.length;
      const image = stage.current?.children[next]?.querySelector("img");
      // A slide still loading waits for the next turn, so that it never slides in blank.
      if (document.hidden || !image?.complete) return;
      setShown({ current: next, previous: current });
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [playing, current]);

  return (
    <section className="ed-banner" aria-labelledby="banner-heading">
      <div ref={stage} className="ed-banner-stage" aria-hidden="true">
        {slides.map(({ desktop, mobile }, index) => (
          <div
            key={index}
            className="ed-banner-slide"
            data-state={index === current ? "current" : index === previous ? "previous" : undefined}
            data-enter={(index === current && previous >= 0) || undefined}
          >
            {COPIES.map((copy) => (
              <picture key={copy} style={{ "--copy": copy } as CSSProperties}>
                {mobile ? <source media="(orientation: portrait)" srcSet={mobile} /> : null}
                <img src={desktop ?? mobile} alt="" fetchPriority={index === 0 ? "high" : "low"} />
              </picture>
            ))}
          </div>
        ))}
      </div>
      <h1 id="banner-heading">
        Everyday.
        <br />
        In bloom.
      </h1>
      <p>Made for days that don’t stand still. Wear what you love, and leave the rest.</p>
      <Link to="/collections" className="button-primary button-light">
        <ButtonMetal />
        Shop now
      </Link>
      {slides.length > 1 ? (
        <button
          type="button"
          className="ed-banner-toggle"
          aria-label={playing ? "Pause slides" : "Play slides"}
          onClick={() => setPlaying(!playing)}
        >
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={playing ? "M4 3h2.5v10H4zM9.5 3H12v10H9.5z" : "M4.5 2.5 13 8l-8.5 5.5z"} />
          </svg>
        </button>
      ) : null}
    </section>
  );
}
