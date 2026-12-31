/** Business details and prices. Change them here; every page and the server read from this file. */
export const site = {
  name: "myrichskin",
  /** The business that takes the payment. Copied from Axiom's site: change it if myrichskin sells separately. */
  seller: "Axiom Health & Education",
  address: "Pallikkara, Kasargod, Kerala 671318, India",
  /** WhatsApp number with country code, digits only. Used for support and weekly check-ins. */
  whatsapp: "919645928755",
  email: "contact@axiomhealthedu.com",
  /**
   * Fill in ONLY after a dermatologist has really checked src/lib/plan.server.ts,
   * e.g. "Dr. Name, MD Dermatology (Reg. no. 12345)". Shown on the landing page when set.
   */
  reviewedBy: "" as string,
  /** Who pays the roughly 30% tax on a challenge prize. Shown beside the prize and in the rules. */
  winnerPaysTax: true as boolean,
  /** Phone calls with your team. Times are India time; closedDays: 0 = Sunday. */
  appointments: { times: ["10:00 AM", "12:00 PM", "4:00 PM", "6:00 PM"], closedDays: [0] },
} as const;

export const offers = {
  plan: { name: "30-day skin plan", paise: 39900 },
  guide: { name: "Budget product guide", paise: 19900 },
  coaching: { name: "90-day plan + WhatsApp check-ins", paise: 79900 },
} as const;
export type OfferId = keyof typeof offers;
export type AddOn = Exclude<OfferId, "plan">;

/** The main plan plus the chosen add-ons, always in the same order. */
export const basket = (addOns: readonly AddOn[]): OfferId[] => [
  "plan",
  ...(["guide", "coaching"] as const).filter((a) => addOns.includes(a)),
];
export const totalPaise = (items: readonly OfferId[]) => items.reduce((n, i) => n + offers[i].paise, 0);
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export const whatsappLink = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
