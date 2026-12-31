import { afterEach, expect, it, vi } from "vitest";
import { openDays } from "@/lib/booking";
import { askMira, isUrgent } from "@/lib/mira.server";
import { memoryStore } from "@/lib/store.server";
import { uiTable } from "@/i18n/ui";

afterEach(() => { vi.unstubAllGlobals(); delete process.env["OPENAI_API_KEY"]; });
it("spots emergencies in every language without the AI", async () => {
  const call = vi.fn(); vi.stubGlobal("fetch", call); process.env["OPENAI_API_KEY"] = "x";
  for (const s of ["I can't breathe properly", "my lips are swollen after the serum", "मुझे साँस लेने में दिक्कत है", "मेरे होंठ सूज गए हैं", "ശ്വാസം കിട്ടുന്നില്ല", "മുഖം വീർത്തു", "ಉಸಿರಾಟಕ್ಕೆ ತೊಂದರೆ", "ನನ್ನ ಮುಖ ಊದಿದೆ", "மூச்சு விட சிரமமாக உள்ளது", "உதடு வீங்கிவிட்டது", "ఊపిరి ఆడటం లేదు", "ముఖం వాచింది"]) {
    expect(isUrgent(s), s).toBe(true); expect((await askMira([{ from: "me", text: s }], "en", null)).reply).toMatch(/112/);
  }
  expect(call).not.toHaveBeenCalled();
  for (const s of ["Which face wash is good?", "मेरा चेहरा ऑयली है", "മുഖക്കുരു ഉണ്ട്", "எண்ணெய் சருமம்"]) expect(isUrgent(s), s).toBe(false);
});
it("fixed replies are translated, and failures don't break the chat", async () => {
  const a = await askMira([{ from: "me", text: "hello" }], "hi", null);
  process.env["OPENAI_API_KEY"] = "x"; vi.stubGlobal("fetch", async () => new Response("no", { status: 500 }));
  const b = await askMira([{ from: "me", text: "hello" }], "hi", null);
  const c = await askMira([{ from: "me", text: "can't breathe" }], "hi", null);
  for (const r of [a, b, c]) { expect(r.canned).toBe(true); expect(uiTable[r.reply]).toBeTruthy(); }
});
it("tells the AI to say it is an AI and to reply in the chosen language", async () => {
  process.env["OPENAI_API_KEY"] = "x"; let sent = "";
  vi.stubGlobal("fetch", async (_: string, i: RequestInit) => { sent = String(i.body); return Response.json({ choices: [{ message: { content: JSON.stringify({ reply: "ശരി", action: "quiz" }) } }] }); });
  expect(await askMira([{ from: "me", text: "hi" }], "ml", null)).toEqual({ reply: "ശരി", action: "quiz", canned: false });
  expect(sent).toMatch(/Never claim or hint that you are human/); expect(sent).toMatch(/മലയാളം/);
});
it("books open days only, one person per time", async () => {
  const d = openDays(new Date("2026-12-31T06:00:00Z")); expect(d[0]).toBe("2027-01-01"); expect(d).not.toContain("2027-01-03"); expect(d).toHaveLength(12);
  const db = memoryStore(), a = { id: "1", created_at: "", day: d[0]!, slot: "10:00 AM", name: "A", phone: "9876543210", topic: "", lang: "en", status: "requested" as const };
  expect(await db.addAppointment(a)).toBe(true); expect(await db.addAppointment({ ...a, id: "2" })).toBe(false);
  await db.setAppointment("1", "cancelled"); expect(await db.addAppointment({ ...a, id: "3" })).toBe(true);
});
