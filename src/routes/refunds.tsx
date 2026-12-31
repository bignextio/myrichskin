import { createFileRoute } from "@tanstack/react-router";
import { Legal } from "@/components/Legal";
import { site } from "@/config/site";
export const Route = createFileRoute("/refunds")({ head: () => ({ meta: [{ title: "Refund policy | myrichskin" }] }), component: () => (
  <Legal title="Refund policy">
    <p>If the plan doesn't suit you, write to {site.email} or WhatsApp us within 7 days of paying, with your payment ID. We'll refund the full amount to the way you paid.</p>
    <p>If you were charged twice, or paid and didn't get your plan, we'll fix it or refund you whenever you tell us.</p>
    <p>Banks usually take 5 to 7 working days to show a refund.</p>
  </Legal>) });
