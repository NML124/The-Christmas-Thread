import { christmas, type ChristmasConfig } from "./christmas";

function displayName(value: string) {
  const text = value.normalize("NFC").trim().replace(/\s+/g, " ");
  const name = text.toLocaleLowerCase("fr").replace(/(^|[\s’-])\p{L}/gu,
    (letter) => letter.toLocaleUpperCase("fr"));
  return name.replace(/\bNehemie\b/g, "Néhémie");
}

function normalizePhoto(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    if (url.hostname === "drive.google.com" || url.hostname === "www.drive.google.com") {
      const fileId = url.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)(?:\/|$)/)?.[1]
        ?? (["/open", "/uc", "/thumbnail"].includes(url.pathname) ? url.searchParams.get("id") : null);
      if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) return null;
      // Drive sharing URLs return an HTML viewer; its thumbnail endpoint serves the image.
      const image = new URL("https://drive.google.com/thumbnail");
      image.searchParams.set("id", fileId);
      image.searchParams.set("sz", "w1000");
      const resourceKey = url.searchParams.get("resourcekey");
      if (resourceKey) image.searchParams.set("resourcekey", resourceKey);
      return image.href;
    }
    return url.href;
  } catch {
    return null;
  }
}

export function recipientPhotosFromQuery(search: string): string[] {
  const value = new URLSearchParams(search).get("url");
  if (!value) return [];
  return [...new Set(value.split(",").map((photo) => normalizePhoto(photo.trim()))
    .filter((photo): photo is string => photo !== null))];
}

export function recipientPhotoFromQuery(search: string): string | null {
  return recipientPhotosFromQuery(search)[0] ?? null;
}

export function personalizedChristmas(segment: string, search = ""): ChristmasConfig | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const parts = decoded.split("&");
  if (parts.length !== 2) return null;
  const [senderName, recipientName] = parts.map(displayName);
  const valid = (name: string) => name.length > 0 && name.length <= 80 &&
    /^[\p{L}\p{M}][\p{L}\p{M}\s.’'-]*$/u.test(name);
  if (!valid(senderName) || !valid(recipientName)) return null;
  const recipientPhotos = recipientPhotosFromQuery(search);
  return { ...christmas, senderName, recipientName, recipientPhotos, recipientPhoto: recipientPhotos[0] ?? null };
}
