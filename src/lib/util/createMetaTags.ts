import ogImage from "@/assets/og/og.png?url";
import ogApplyImage from "@/assets/og/og-apply.png?url";
import app from "@/lib/config/app.config";
import { BASE_URL } from "@/lib/config/env.config";

interface Params {
  title?: string;
  description?: string;
  image?: string;
  keywords?: string;
  url?: string;
}

/**
 * Static share images, imported so Vite fingerprints their URLs
 * (`/assets/og-<hash>.png`). Link previews cache an image by URL for days, so
 * a changed image must get a new URL; the hash does that automatically. The
 * unversioned `public/arbor_og*.png` copies keep serving links already shared
 */
const STATIC_OG_IMAGES = { og: ogImage, "og-apply": ogApplyImage } as const;

/** Absolute, fingerprinted URL of a static share image */
export const staticOgImage = (name: keyof typeof STATIC_OG_IMAGES) =>
  new URL(STATIC_OG_IMAGES[name], BASE_URL).toString();

/**
 * Create meta tags.
 */
const createMetaTags = ({
  title: _title,
  description: _description,
  url: _url,
  image,
  keywords,
}: Params = {}) => {
  const title = _title ? `${_title} | ${app.name}` : app.name,
    description = _description ?? app.description,
    url = _url ?? BASE_URL;

  const tags = [
    { title },
    {
      name: "description",
      content: description,
    },
    { name: "keywords", content: keywords },
    { name: "twitter:title", content: title },
    {
      name: "twitter:description",
      content: description,
    },
    { name: "twitter:creator", content: "@omnidotdev" },
    { name: "twitter:url", content: url },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    {
      property: "og:description",
      content: description,
    },
    { property: "og:url", content: url },
    { name: "twitter:image", content: image ?? staticOgImage("og") },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:image", content: image ?? staticOgImage("og") },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
  ];

  return tags;
};

export default createMetaTags;
