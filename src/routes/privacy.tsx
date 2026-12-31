import { createFileRoute } from "@tanstack/react-router";
import { Legal } from "@/components/Legal";
import { site } from "@/config/site";
export const Route = createFileRoute("/privacy")({ head: () => ({ meta: [{ title: "Privacy | myrichskin" }] }), component: () => (
  <Legal title="Privacy notice">
    <p>{site.seller} runs {site.name} and is responsible for your data.</p>
    <h2>What we collect</h2><ul><li>Quiz answers, including skin, allergy and pregnancy or treatment answers.</li><li>Your name, mobile number and, if you give it, email.</li><li>Your checklist, water count and weekly notes.</li><li>Call requests: your name, number, chosen time and what you want to talk about.</li><li>Payment status from Razorpay. We never see your card or UPI details.</li></ul>
    <h2>How we use it</h2><p>To make and show your plan, take payment, answer you, and see how our ads perform. We use it because you agreed, and to deliver what you bought.</p>
    <h2>Ads</h2><p>We tell Meta that a visit, quiz or purchase happened, with the amount. For purchases we may also send a scrambled (hashed) form of your mobile number and email so Meta can match the sale to an ad. We never send Meta your quiz answers, skin profile or plan link.</p>
    <h2>Mira, our AI helper</h2><p>Mira is a computer program, not a person. Your messages, and your skin plan if you have one, go to OpenAI to write each reply. We don't send your name, number or email unless you type them. We don't store the chat; it stays in your browser until you close it.</p>
    <h2>Weather</h2><p>If you ask for local weather, we round your location to about 11 km and send it, or the city you type, to Open-Meteo. Your phone remembers the place. We don't store it with your details.</p>
    <h2>Who handles it</h2><p>Our hosting and database provider, Razorpay for payments, Meta for ad measurement, OpenAI for Mira's replies, Open-Meteo for weather, and WhatsApp if you message us.</p>
    <h2>Your choices</h2><p>Write to {site.email} to see, correct or delete your data, or to withdraw your consent. Deleting it also removes your plan. We keep payment records for as long as tax law requires.</p>
  </Legal>) });
