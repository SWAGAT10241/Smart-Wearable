import { useEffect } from "react";

const DOMAIN = "https://www.teaminfinitylabs.tech";
const DEFAULT_TITLE = "TrailGuard — Off-grid fall rescue";
const DEFAULT_DESCRIPTION =
  "Off-grid fall detection and LoRa mesh alerts for hikers and lone workers. TrailGuard shares location and vitals with rescuers only during an active emergency.";

export default function usePageMeta({ title, description, path = "/" }) {
  useEffect(() => {
    document.title = title || DEFAULT_TITLE;

    let desc = document.querySelector('meta[name="description"]');
    if (!desc) {
      desc = document.createElement("meta");
      desc.setAttribute("name", "description");
      document.head.appendChild(desc);
    }
    desc.setAttribute("content", description || DEFAULT_DESCRIPTION);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${DOMAIN}${path}`);
  }, [title, description, path]);
}
