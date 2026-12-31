import { useEffect, type CSSProperties, type DetailedHTMLProps, type HTMLAttributes } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";
import { useCart } from "~/lib/cart";
import { formatCents, type RunwayLook, type RunwayPiece } from "~/lib/runway-looks";

import "~/runway.css";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "solene-runway": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}

const COUNT_WORDS = ["No", "One", "Two", "Three"];

const firstAvailable = (piece: RunwayPiece) =>
  piece.variants.find((variant) => variant.available) ?? piece.variants[0];

const cssVars = (vars: Record<string, number>) => vars as CSSProperties;

/**
 * Runway lookbook: models turn as the page scrolls while their clothes hang beside them.
 * React renders the markup once; the custom element in lib/runway.ts moves everything.
 */
export function Runway({ looks, currency }: { looks: readonly RunwayLook[]; currency: string }) {
  const cartReady = useCart((state) => !state.loading);
  useEffect(() => {
    void import("~/lib/runway");
  }, []);

  if (looks.length === 0) return null;

  return (
    <solene-runway
      className="slr"
      data-scroll="true"
      data-currency={currency}
      data-cart-ready={String(cartReady)}
    >
      <section
        className="rw"
        aria-label="Lookbook"
        style={{ "--glow": looks[0].tone } as CSSProperties}
      >
        <div className="rw-words" aria-hidden="true">
          {looks.map(({ name }, index) => (
            <span key={name} className={index === 0 ? "is-on" : undefined}>
              {name}
            </span>
          ))}
        </div>
        <div className="rw-floor" aria-hidden="true" />
        <div
          className="rw-stage"
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label="Looks"
        >
          {looks.map((look, index) => (
            <div key={look.name} className="rw-figure" aria-hidden={index !== 0} style={HIDDEN}>
              <span className="rw-shadow" />
              <div className="rw-body">
                <img className="rw-img" src={look.model} alt={look.alt} draggable={false} />
              </div>
            </div>
          ))}
        </div>

        {looks.map((look, index) => (
          <Look key={look.name} look={look} currency={currency} hidden={index !== 0} />
        ))}

        {looks.length > 1 ? (
          <div className="rw-step">
            <button type="button" aria-label="Previous look" data-go="-1">
              <Arrow d="M20 12H5M11 5l-7 7 7 7" />
            </button>
            <div className="rw-ticks" role="group" aria-label="Choose a look">
              {looks.map((look, index) => (
                <button
                  key={look.name}
                  type="button"
                  aria-label={`Look ${index + 1}, ${look.name}`}
                  aria-current={index === 0}
                  className={index === 0 ? "is-on" : undefined}
                >
                  <i />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Next look" data-go="1">
              <Arrow d="M4 12h15M13 5l7 7-7 7" />
            </button>
          </div>
        ) : null}

        <span className="rw-chip" aria-hidden="true">
          Add
        </span>
        <div className="rw-toast" role="status" aria-live="polite" />
      </section>
    </solene-runway>
  );
}

const HIDDEN = {
  "--x": 0,
  "--y": 0,
  "--s": 1,
  "--b": "0px",
  "--o": 0,
  "--r": "0deg",
} as CSSProperties;

function Arrow({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Look({ look, currency, hidden }: { look: RunwayLook; currency: string; hidden: boolean }) {
  const { pieces } = look;
  const total = pieces
    .map(firstAvailable)
    .reduce((sum, variant) => sum + (variant.available ? variant.cents : 0), 0);

  return (
    <div className="rw-look" hidden={hidden} data-tone={look.tone}>
      <h2 className="rw-sr">{look.name}</h2>
      <div className="rw-label">
        <p>In this look</p>
        <p>
          {`${COUNT_WORDS[pieces.length]} piece${pieces.length === 1 ? "" : "s"}${look.note ? ` · ${look.note}` : ""}`}
        </p>
      </div>
      <ul className="rw-pieces" role="list" style={cssVars({ "--count": pieces.length })}>
        {pieces.map((piece, index) => (
          <Piece key={piece.title} piece={piece} index={index} currency={currency} />
        ))}
      </ul>
      <button type="button" className="rw-all">
        <ButtonMetal />
        <span data-label data-cart-label="Add to cart">
          Complete the look
        </span>
        <span data-total={total}>{formatCents(total, currency)}</span>
      </button>
    </div>
  );
}

function Piece({
  piece,
  index,
  currency,
}: {
  piece: RunwayPiece;
  index: number;
  currency: string;
}) {
  const picked = firstAvailable(piece);
  const image = picked.image ?? piece.image;
  const reduced = picked.compareAtCents > picked.cents;

  return (
    <li
      className="rw-piece"
      style={cssVars({ "--k": index })}
      data-title={piece.title}
      data-price={picked.cents}
      data-available={picked.available}
      data-variant={picked.id}
      data-variants={JSON.stringify(piece.variants)}
    >
      <div className="rw-cloth">
        {image ? <img src={image} alt={piece.title} draggable={false} /> : null}
      </div>
      <div className="rw-info">
        <h3>
          <Link to={piece.href}>{piece.title}</Link>
        </h3>
        <div className="rw-text">
          {piece.detail ? <p className="rw-detail">{piece.detail}</p> : null}
          <p className="rw-price">
            <b>{formatCents(picked.cents, currency)}</b>
            <s hidden={!reduced}>{reduced ? formatCents(picked.compareAtCents, currency) : ""}</s>
          </p>
        </div>
        <div className="rw-options">
          {piece.options.map(({ name, values }, position) => (
            <div
              key={name}
              className="rw-sizes"
              role="radiogroup"
              aria-label={`${name} of ${piece.title}`}
            >
              {values.map((value) => {
                const swatch = value.image ? `url("${value.image}")` : value.color;
                return (
                  <button
                    key={value.name}
                    type="button"
                    role="radio"
                    className={swatch ? "rw-swatch" : undefined}
                    style={swatch ? ({ "--swatch": swatch } as CSSProperties) : undefined}
                    title={swatch ? value.name : undefined}
                    aria-label={swatch ? value.name : undefined}
                    aria-checked={picked.values[position] === value.name}
                    data-value={value.name}
                    disabled={
                      !piece.variants.some(
                        (variant) => variant.available && variant.values[position] === value.name,
                      )
                    }
                  >
                    {swatch ? null : value.name}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="rw-add"
        aria-pressed="false"
        aria-label={`Add ${piece.title} to bag`}
        disabled={!picked.available}
      >
        {picked.available ? "Add" : "Sold out"}
      </button>
    </li>
  );
}
