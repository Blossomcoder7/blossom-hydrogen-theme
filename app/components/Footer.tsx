import type { ReactNode } from "react";
import { Link, useFetcher } from "react-router";

import type { FooterLinks } from "~/lib/root-layout";
import type { StorefrontShop } from "~/lib/storefront-shop";
import type { action as newsletterAction } from "~/routes/newsletter";

import { PaymentMethodIcon } from "./PaymentMethodIcon";

import "~/footer.css";

// Edit the words here. Only promise what the store really offers.
const PROMISES: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Delivery across India",
    text: "Shipping costs are shown at checkout.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M3 9.5h18M3 14.5h18M12 2.5c-5 5.5-5 13.5 0 19M12 2.5c5 5.5 5 13.5 0 19" />
      </>
    ),
  },
  {
    title: "Returns",
    text: "Not quite right? Get in touch and we’ll help.",
    icon: (
      <>
        <path d="M2.5 6.5h12v10h-12zM14.5 9.5h4l3 3.5v3.5h-7" />
        <circle cx="6.5" cy="17" r="2" />
        <circle cx="17.5" cy="17" r="2" />
      </>
    ),
  },
  {
    title: "Protection",
    text: "Rest assured, all orders are processed securely.",
    icon: (
      <path d="M3.5 3h17v9c0 4.5-4 7.5-8.5 9.5C7.5 19.5 3.5 16.5 3.5 12zM8.5 11l2.5 2.5 4.5-4.5" />
    ),
  },
  {
    title: "Support",
    text: "A question about your order? We’re here to help.",
    icon: <path d="m12 2.5 2.9 6.2 6.6.9-4.8 4.7 1.2 6.7-5.9-3.3L6.1 21l1.2-6.7L2.5 9.6l6.6-.9z" />,
  },
  {
    title: "Faster checkout",
    text: "Shop Pay remembers your details for next time.",
    icon: (
      <path d="M19 7V4H4a1.5 1.5 0 0 0 0 3h16.5v13H4a1.5 1.5 0 0 1-1.5-1.5v-13M21.5 11.5H16v4h5.5zM18 13.5h.5" />
    ),
  },
];

export function Footer({ shopInfo, links }: { shopInfo: StorefrontShop; links: FooterLinks }) {
  return (
    <footer className="site-footer">
      <ul role="list" className="footer-promises">
        {PROMISES.map(({ title, text, icon }) => (
          <li key={title}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              {icon}
            </svg>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>

      <p className="footer-story">
        Blossom is made for days that don’t stand still. Wear what you love, and leave the rest.
        Visit <Link to="/collections">our collections</Link> to find your next favourite.
      </p>

      <div className="footer-columns">
        <LinkColumn title="Collections" links={links.collections} />
        <LinkColumn title="Info" links={links.info} />
        <LinkColumn title="Popular" links={links.popular} />
        <Newsletter privacyPolicy={links.privacyPolicy} />
      </div>

      <div className="footer-menu">
        {links.menu.map((link) => (
          <Link key={link.to} to={link.to}>
            {link.title}
          </Link>
        ))}
      </div>

      <div className="footer-end">
        <p>
          Copyright © {new Date().getFullYear()} <Link to="/">{shopInfo.name}</Link>
        </p>
        <a href="https://www.shopify.com">Powered by Shopify</a>
        {shopInfo.paymentMethods.length > 0 ? (
          <ul role="list" aria-label="Payment methods">
            {shopInfo.paymentMethods.map((method) => (
              <li key={method}>
                <PaymentMethodIcon method={method} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </footer>
  );
}

function LinkColumn({ title, links }: { title: string; links: FooterLinks["menu"] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <h2>{title}</h2>
      <ul role="list">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to}>{link.title}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Newsletter({ privacyPolicy }: { privacyPolicy: string | null }) {
  const fetcher = useFetcher<typeof newsletterAction>();
  const result = fetcher.state === "idle" ? fetcher.data : undefined;

  return (
    <section className="footer-newsletter" aria-labelledby="newsletter-heading">
      <h2 id="newsletter-heading">Newsletter</h2>
      {result?.ok ? null : (
        <fetcher.Form method="post" action="/newsletter">
          <label htmlFor="newsletter-email">Sign up for new arrivals and offers</label>
          <div>
            <input
              id="newsletter-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email"
              aria-describedby="newsletter-status"
            />
            <button type="submit" aria-label="Sign up" disabled={fetcher.state !== "idle"}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" />
              </svg>
            </button>
          </div>
        </fetcher.Form>
      )}
      <p id="newsletter-status" role="status" data-ok={result?.ok}>
        {result?.message}
      </p>
      {privacyPolicy ? (
        <p>
          Read our <a href={privacyPolicy}>privacy policy</a>.
        </p>
      ) : null}
    </section>
  );
}
