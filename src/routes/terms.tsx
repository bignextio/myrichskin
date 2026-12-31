import { createFileRoute } from "@tanstack/react-router";
import { Legal } from "@/components/Legal";
import { site } from "@/config/site";
export const Route = createFileRoute("/terms")({ head: () => ({ meta: [{ title: "Terms | myrichskin" }] }), component: () => (
  <Legal title="Terms">
    <p>{site.name} is run by {site.seller}, {site.address}.</p>
    <h2>What you buy</h2><p>A digital skincare plan made by fixed rules from your quiz answers, for one person aged 18 or older. You pay once. Skincare products aren't included.</p>
    <h2>What it isn't</h2><p>It isn't a diagnosis, prescription or medical treatment, and we don't promise results. See a doctor for painful, spreading or lasting skin problems. Patch test anything new and check labels for your allergies.</p>
    <h2>WhatsApp check-ins</h2><p>If you add the 90-day plan, our team replies to one check-in a week for 90 days from the day you pay. Replies are general guidance, not medical care or an emergency service.</p>
    <h2>Your link</h2><p>Your plan opens from a private link. Keep it to yourself, because anyone who has it can see the plan.</p>
    <h2>Contact</h2><p>{site.email}</p>
  </Legal>) });
