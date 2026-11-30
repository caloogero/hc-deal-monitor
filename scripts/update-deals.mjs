// Collects healthcare M&A candidates from RSS feeds into data/inbox.json.
// It never edits data/deals.json: a person reviews the inbox and promotes items.
// Requires Node 18+ (built-in fetch). No dependencies.
import { readFile, writeFile } from "node:fs/promises";

// Add or change feeds here. Confirm each URL opens in a browser before relying on it.
const FEEDS = [
  { source: "Becker's", url: "https://www.beckershospitalreview.com/feed/" },
  { source: "Fierce Healthcare", url: "https://www.fiercehealthcare.com/rss/xml" },
];

// An item becomes a candidate only if its title or summary matches one of these.
const KEYWORDS = [
  /\bacquir(e|es|ed|ing|ition)\b/i, /\bmerger\b/i, /\bmerge(s|d)?\b/i, /\bto buy\b/i,
  /\bbuys?\b/i, /\btake[- ]private\b/i, /\bdefinitive agreement\b/i, /\bletter of intent\b/i,
  /\bjoin(s|ing)? (forces|system)\b/i, /\baffiliat(e|es|ion)\b/i, /\bdivest/i,
];

const MAX_INBOX = 300;

const decode = (s = "") =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
   .replace(/<[^>]+>/g, " ")
   .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
   .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, "\u2019")
   .replace(/\s+/g, " ").trim();

const tag = (xml, name) => {
  const m = xml.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i"));
  return m ? decode(m[1]) : "";
};

function parseFeed(xml, source) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map((b) => {
    let link = tag(b, "link");
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ""; }
    const when = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated");
    const d = when ? new Date(when) : null;
    return {
      source,
      title: tag(b, "title"),
      url: link,
      date: d && !isNaN(d) ? d.toISOString().slice(0, 10) : "",
      snippet: (tag(b, "description") || tag(b, "summary")).slice(0, 280),
    };
  }).filter((i) => i.title && i.url);
}

const readJson = async (p, fallback) => {
  try { return JSON.parse(await readFile(p, "utf8")); } catch { return fallback; }
};

const deals = await readJson("data/deals.json", []);
const inbox = await readJson("data/inbox.json", []);
const seen = new Set([...deals.map((d) => d.url), ...inbox.map((i) => i.url)]);

let added = 0;
for (const feed of FEEDS) {
  try {
    const res = await fetch(feed.url, {
      headers: { "User-Agent": "deal-ledger/1.0 (RSS reader; contact: set-your-email@example.com)" },
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const items = parseFeed(await res.text(), feed.source);
    for (const it of items) {
      if (seen.has(it.url)) continue;
      if (!KEYWORDS.some((k) => k.test(it.title + " " + it.snippet))) continue;
      inbox.push(it); seen.add(it.url); added++;
    }
    console.log(feed.source + ": " + items.length + " items read");
  } catch (err) {
    console.warn(feed.source + ": skipped (" + err.message + ")");
  }
}

inbox.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
await writeFile("data/inbox.json", JSON.stringify(inbox.slice(0, MAX_INBOX), null, 2) + "\n");
console.log("Added " + added + " new candidate(s). Inbox size: " + Math.min(inbox.length, MAX_INBOX));
