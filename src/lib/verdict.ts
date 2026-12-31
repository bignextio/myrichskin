/** The ad test rule: scale under ₹350 a sale, fix up to ₹600, stop above that or after ₹2,500 with no sale. */
export function verdict(spend: number, sales: number) {
  if (!sales) return spend >= 2500 ? "Stop: change the ad angle or the idea." : "Keep going until ₹2,500.";
  const cost = spend / sales;
  if (cost < 350) return "Scale slowly.";
  return cost <= 600 ? "Improve the quiz, page and checkout offers." : "Stop: change the ad angle or the idea.";
}
