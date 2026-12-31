import { createFileRoute } from "@tanstack/react-router";
import { Legal } from "@/components/Legal";
import { offers, rupees, site } from "@/config/site";
import { getRules } from "@/lib/api";
import { CHALLENGE_DAYS, ENTRY_GRACE, MIN_DAYS, whenLabel } from "@/lib/challenge";

export const Route = createFileRoute("/challenge-rules")({ loader: () => getRules(), head: () => ({ meta: [{ title: "Challenge rules | myrichskin" }] }), component: Rules });
function Rules() {
  const c = Route.useLoaderData();
  return (
    <Legal title="Challenge rules">
      <p>The challenge is run by {site.seller}, {site.address}. Contact: {site.email}.</p>
      <h2>Joining</h2><p>You must be 18 or older and live in India. A slot goes to each person who buys the {offers.plan.name} ({rupees(offers.plan.paise)}) while slots are open, in the order payments are confirmed. {c && <>This challenge has {c.slots} slots and starts on <span suppressHydrationWarning>{whenLabel(c.startsAt, "en")}</span> India time.</>} Slots close when they run out or when the challenge starts. If you pay and don't get a slot, you can keep the plan or ask for a full refund within 7 days. A refund gives up your slot.</p>
      <h2>Taking part</h2><p>Day 1 is the same for everyone. Tick your morning and night routine in the app. Put your skin first: stop if a product irritates you. Missing days for that reason is fine, and nobody should use more product, or stronger product, to do well here.</p>
      {c?.prize && <>
        <h2>Prize</h2><p>One {c.prize.name}{c.prize.paise > 0 && `, worth about ${rupees(c.prize.paise)}`}, for one winner. It can't be exchanged for cash. {site.winnerPaysTax ? "Tax is due on prizes in India at about 30% of the value. The winner pays it to us before we hand over the prize, and we deposit it with the government." : "We pay the tax due on the prize."} {/iphone|ipad|apple/i.test(c.prize.name) && "Apple is not a participant in or sponsor of this promotion."}</p>
        <h2>How the winner is chosen</h2><ul><li>Log both routines on at least {MIN_DAYS} of the {CHALLENGE_DAYS} days.</li><li>From day {CHALLENGE_DAYS - 2} until {ENTRY_GRACE} days after day {CHALLENGE_DAYS}, send one written entry in the app: what you changed in your routine and what you learned. Any of the app's six languages is fine.</li><li>Our judges score each entry for honesty (10), usefulness to others (10) and clarity (10). The highest score wins. If scores tie, the entry with the higher usefulness score wins, and after that the judges compare the tied entries again.</li><li>There is no draw or element of luck. Skin results, photos and looks aren't judged. Buying add-ons doesn't help.</li></ul>
        <h2>Results</h2><p>We contact the winner on the mobile number used at checkout within 14 days of entries closing. The winner has 7 days to reply and show proof of age and identity. After that, the next highest entry wins. We publish the winner's name only if they agree. Employees and their families can't win.</p>
      </>}
      <h2>Changes</h2><p>We won't reduce the prize or change how the winner is chosen after people have joined. If we have to cancel, everyone with a slot can get a full refund.</p>
    </Legal>
  );
}
