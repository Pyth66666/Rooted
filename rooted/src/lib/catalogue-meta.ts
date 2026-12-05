// Catalogue counts and dates for any page, client or server, without loading the catalogue itself.
import meta from "../data/catalogue-meta.json" with { type: "json" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Formatted by hand: Intl output differs between Node and the Workers runtime ("Sep" vs "Sept").
export function formatDay(iso: string) {
  return iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : "";
}

/** The advisor's catalogue: Watsons Malaysia only (the B2B retailer demo). */
export const CATALOGUE_COUNT = meta.watsons.count;
export const CATALOGUE_CHECKED = formatDay(meta.watsons.checked);
export const CATALOGUE_RETAILER = "Watsons Malaysia";
/** The wider catalogue used for suggestions after a scan: every retailer. */
export const ALL_COUNT = meta.all.count;
export const ALL_RETAILERS = Object.keys(meta.all.retailers);
