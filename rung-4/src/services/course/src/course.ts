import type { Course, Lo } from "@tutors/model";

const ASSET_ORIGIN = "https://{{COURSEURL}}";
let assetBase = "/";

export function setCourseAssetBase(documentUrl: string): void {
  assetBase = new URL(".", documentUrl).href;
}

export function assetUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith(ASSET_ORIGIN)) return new URL(url.slice(ASSET_ORIGIN.length), assetBase).href;
  if (url.startsWith("/")) return new URL(url.slice(1), assetBase).href;
  if (/^https?:\/\//i.test(url)) {
    const base = new URL(assetBase);
    return base.protocol === "http:" && url.startsWith(`https://${base.host}/`) ? `http://${url.slice("https://".length)}` : url;
  }
  return new URL(url, assetBase).href;
}

/** The home page never renders step objects as cards. */
export const childrenOf = (lo: Lo): Lo[] => ((lo as { los?: Lo[] }).los ?? []).filter((child) => child.type !== "step");
