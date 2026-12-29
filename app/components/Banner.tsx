const files = import.meta.glob<string>("../assets/banner/*.{webp,avif,jpg,jpeg,png}", {
  eager: true,
  import: "default",
  query: "?url",
});

const picture = (name: string) =>
  Object.entries(files).find(([path]) => path.includes(`/${name}.`))?.[1];

/** Full-screen homepage banner. Its images are the files in app/assets/banner. */
export function Banner() {
  const mobile = picture("mobile");
  const desktop = picture("desktop") ?? mobile;

  return (
    <section className="ed-banner" aria-labelledby="banner-heading">
      {desktop ? (
        <picture>
          {mobile ? <source media="(orientation: portrait)" srcSet={mobile} /> : null}
          <img src={desktop} alt="" fetchPriority="high" />
        </picture>
      ) : null}
      <h1 id="banner-heading">
        Everyday.
        <br />
        In bloom.
      </h1>
      <p>Made for days that don’t stand still. Wear what you love, and leave the rest.</p>
    </section>
  );
}
