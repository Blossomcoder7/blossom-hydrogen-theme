import { useLayoutEffect, useState } from "react";

/** Runs before the first paint, so a dark page never flashes white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}`;

function savedDark() {
  try {
    return localStorage.getItem("theme") === "dark";
  } catch {
    return false; // Storage is blocked.
  }
}

function apply(dark: boolean) {
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
}

/** Switches dark mode. The colors are in dark.css. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  // Applied again because React clears the script's mark if it has to rebuild the page.
  useLayoutEffect(() => {
    const saved = savedDark();
    apply(saved);
    setDark(saved);
  }, []);

  return (
    <button
      type="button"
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => {
        apply(!dark);
        setDark(!dark);
        try {
          localStorage.setItem("theme", dark ? "light" : "dark");
        } catch {
          // Storage is blocked: the choice lasts until the next page load.
        }
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
