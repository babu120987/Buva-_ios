const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const inr = (paise: number | null | undefined) => `₹${rupees.format(Math.round(Number(paise || 0) / 100))}`;

export const familyLabel = (family: string) => family.charAt(0).toUpperCase() + family.slice(1);

export const productSubtitle = (p: { concentration?: string | null; sizeMl?: number | null }) =>
  [p.concentration, p.sizeMl ? `${p.sizeMl} ml` : null].filter(Boolean).join(" · ");

export const orderStatusLabel = (status: string) =>
  ({
    pending: "Order placed",
    confirmed: "Confirmed",
    packed: "Packed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned"
  })[status] || status.charAt(0).toUpperCase() + status.slice(1);

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const timeLeft = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "ending now";
  const h = Math.floor(ms / 3_600_000);
  if (h >= 48) return `${Math.floor(h / 24)} days left`;
  if (h >= 1) return `${h}h ${Math.floor((ms % 3_600_000) / 60_000)}m left`;
  return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
};
