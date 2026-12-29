import { Link } from "react-router";

import { CountrySelector } from "./CountrySelector";

import "~/header.css";

// Edit the words here.
const MESSAGE = "New arrivals now in store";

export function AnnouncementBar() {
  return (
    <div role="region" aria-label="Announcement" className="announcement-bar">
      <div>
        <CountrySelector />
        <Link to="/collections">Our collections</Link>
      </div>
      <p>{MESSAGE}</p>
      <div>
        <Link to="/pages/contact">Contact</Link>
      </div>
    </div>
  );
}
