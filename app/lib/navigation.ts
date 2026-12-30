import type { RootLayoutQueryResult } from "~/lib/root-layout";

type Image = { url: string; altText: string | null };

export type NavLink = { title: string; to: string };
export type NavColumn = NavLink & { links: NavLink[] };
export type NavCard = NavLink & { label: string; image: Image };

/** A top-level menu entry. With columns or cards, it opens a mega menu. */
export type NavItem = NavLink & { columns: NavColumn[]; cards: NavCard[] };

type MenuData = Pick<RootLayoutQueryResult, "menu" | "collections" | "products" | "shop">;

/** Menu links are absolute. Links to the store itself become paths in this app. */
export function menuPath(url: string | null | undefined, storeUrl: string): string {
  if (!url) return "/";
  const { host, pathname, search } = new URL(url, storeUrl);
  if (host !== new URL(storeUrl).host && !host.endsWith(".myshopify.com")) return url;
  // The router adds this app's own country prefix, so drop the one Shopify may include.
  const path = pathname.replace(/^\/en(-[a-z]{2})?(?=\/|$)/i, "") || "/";
  return path === "/collections/all" ? "/collections" : path + search;
}

/**
 * Turns the store's "Main menu" into the header navigation. In Shopify admin, a second-level item
 * that has its own sub-items is a column; one that links to a collection or product with a photo
 * and has no sub-items is a picture card.
 */
export function buildNavigation(data: MenuData): NavItem[] {
  const toPath = (url: string | null | undefined) => menuPath(url, data.shop.primaryDomain.url);

  const items = (data.menu?.items ?? []).map((item): NavItem => {
    const nav: NavItem = { title: item.title, to: toPath(item.url), columns: [], cards: [] };
    const loose: NavLink[] = [];
    for (const child of item.items) {
      const link = { title: child.title, to: toPath(child.url) };
      const image =
        child.resource?.__typename === "Collection"
          ? child.resource.image
          : child.resource?.__typename === "Product"
            ? child.resource.featuredImage
            : null;
      if (child.items.length > 0) {
        const links = child.items.map(({ title, url }) => ({ title, to: toPath(url) }));
        nav.columns.push({ ...link, links });
      } else if (image) {
        nav.cards.push({ ...link, label: item.title, image });
      } else {
        loose.push(link);
      }
    }
    if (loose.length > 0) nav.columns.unshift({ title: item.title, to: nav.to, links: loose });
    return nav;
  });

  if (items.length === 0) items.push({ title: "Shop", to: "/collections", columns: [], cards: [] });

  // Until the catalog link has sub-items of its own, fill it with what the store sells.
  const catalog = items.find((item) => item.to === "/collections");
  if (catalog && catalog.columns.length === 0 && catalog.cards.length === 0) {
    const links = data.collections.nodes
      .filter(({ handle, title }) => handle !== "frontpage" && !/^look \d+/i.test(title))
      .map(({ handle, title }) => ({ title, to: `/collections/${handle}` }));
    const products = data.products.nodes.map((product) => ({
      title: product.title,
      to: `/products/${product.handle}`,
      image: product.featuredImage,
    }));
    if (links.length > 0) catalog.columns.push({ title: "Categories", to: catalog.to, links });
    if (products.length > 2) {
      catalog.columns.unshift({ title: "New in", to: catalog.to, links: products.slice(2) });
    }
    catalog.cards = products
      .slice(0, 2)
      .flatMap(({ image, ...link }) => (image ? { ...link, label: "New in", image } : []));
  }
  return items;
}
