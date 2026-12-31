# myrichskin PWA (MVP)

Free skin quiz → teaser → ₹399 Razorpay checkout → private 30-day plan that installs on the phone and works offline.

## Try it now (no accounts, no money)

Install [Bun](https://bun.sh) and Node 22+, then:

    bun install

When that finishes:

    bun run demo

Open http://localhost:3000. The sales page is `/admin` with the key `demo-admin-key`. Demo data resets on restart.
Offline mode and installing need a built app: `bun run build`, then `DEMO_MODE=1 bun run start`.
Never set `DEMO_MODE` on the live server: it unlocks plans without payment.
On Windows, set the variables first (`set DEMO_MODE=1`) and run `bunx vite dev`.

## Languages

English, Hindi, Malayalam, Kannada, Tamil and Telugu. Add `?lang=ml` (or `hi`, `kn`, `ta`, `te`, `en`) to an ad link to open the app in that language. Without it, the app uses the customer's saved choice, then their phone's language.
Text is in `src/i18n/ui.ts` and `src/i18n/plan.ts`. The tests fail if a translation is missing. Legal pages and the Razorpay window aren't translated.

## Mira (AI helper) and calls

Set `OPENAI_API_KEY` to turn on AI replies. Without it Mira answers three common questions and offers a call. Emergencies get a fixed "call 112" reply without the AI. Her instructions are in `src/lib/mira.server.ts`. She always says she's an AI.
Call times and closed days are in `src/config/site.ts`. Requests show up in `/admin`, where you confirm them and message the customer on WhatsApp.

## 30-day challenge

Set it up in `/admin`: start time, slots, prize, and two switches (open for joining, show the prize). Both are off until you turn them on.
A slot is given only when a payment is confirmed, so the progress bar is always the real number. Refunds free the slot. The "someone took a slot" message shows real payments from the last 7 days, without names. When slots run out, or the challenge starts, the plan can still be bought without a slot. Everyone with a slot shares the same Day 1.
Rules are at `/challenge-rules` and are a draft for a lawyer to check. `winnerPaysTax` in `src/config/site.ts` sets who pays the prize tax.
The before/after face is a drawing and says so. Use real customer photos only with written consent and without retouching.

## Weather and water

The weather card uses [Open-Meteo](https://open-meteo.com/en/pricing). Its free service is for non-commercial use only, so set `OPEN_METEO_API_KEY` from a paid plan on the live app. Without a key the card is hidden, except in demo mode. Keep the "Weather: Open-Meteo" credit; the data licence asks for it.
The water counter is on the plan's Today tab. Customers choose their own goal, starting at 8 glasses of 250 ml.

## Go live

1. **Database:** run `db/schema.sql`, then `db/002_challenge.sql`, in the Supabase SQL editor. Tables start with `mrs_`, so Axiom's project works too, but a separate one is cleaner.
2. **Environment:** copy the names in `.env.example` into Coolify as runtime variables. Add `VITE_META_PIXEL_ID` as a build argument as well.
3. **Deploy** with the `Dockerfile`, port 3000, on HTTPS (a PWA needs it).
4. **Razorpay:** turn on automatic capture. Add the webhook `https://YOUR-DOMAIN/api/razorpay-webhook` for `payment.captured`, `payment.failed`, `order.paid` and `refund.processed`. If Axiom shares the account, both webhooks get every event and each app ignores the other's orders.
5. **Test** one payment and one refund with `rzp_test_` keys before switching to live keys.

## Before running ads

- A dermatologist must review `src/lib/plan.server.ts` (all routine rules and guide prices). Then fill `reviewedBy` in `src/config/site.ts`.
- Have a native speaker read each language, starting with the health warnings and the consent line.
- Test Mira with real questions in every language before switching her on for customers.
- The seller in `src/config/site.ts` is BigNext Technologies. Use BigNext's own Razorpay account, so the name customers pay matches.
- Have the terms, privacy and 7-day refund policy checked. They're drafts.
- GST invoices aren't generated here. Axiom's invoice code can be ported, or issue them by hand.
- Target 18+ in Meta. Avoid cure claims, before/after promises and lines that call out someone's skin.
- WhatsApp check-ins (₹799 add-on) are answered by a person. Remove that offer if nobody can reply weekly.

## Taken from Axiom

Razorpay signature checks with their tests, India-time helpers, the order-reuse and webhook approach, the day grid, and the Docker setup. Axiom's sign-in is left out on purpose: ad visitors shouldn't need a password before paying.

## Where things are

| Change | File |
| --- | --- |
| Prices, seller, contacts | `src/config/site.ts` |
| Questions | `src/lib/quiz.ts` |
| Plan rules and guide | `src/lib/plan.server.ts` |
| Server functions | `src/lib/api.ts` |
| Meta events | `src/lib/browser.ts`, `src/lib/meta.server.ts` |
