// Refresh the "Latest essay" polaroid in WorkSection from the Substack feed.
//
//   node scripts/capture-substack.mjs && node scripts/optimize-images.mjs
//
// Writes src/data/substack-latest.json (title, subtitle, date, url) and
// downloads that post's cover to src/assets/previews/substack-latest.<ext>;
// the optimizer then turns the cover into WebP. Review the diff before
// committing: the card shows whatever this picks.
//
// Monthly link roundups ("July links", "Links for May 2025") are skipped, so
// the card always shows an essay. Pass a slug to pin a specific post instead:
//   node scripts/capture-substack.mjs why-do-i-want-what-i-want
import fs from "node:fs";

const FEED = "https://vats.substack.com/feed";
const ROOT = "/Users/vats/Programming/personal-website/src";
const IS_ROUNDUP = /\blinks\b/i;
const wantSlug = process.argv[2];

const decode = (s) =>
  s
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

const xml = await (await fetch(FEED)).text();
const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
  const tag = (t) => decode(item.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] ?? "");
  return {
    title: tag("title"),
    subtitle: tag("description"),
    date: new Date(tag("pubDate")).toISOString().slice(0, 10),
    url: tag("link"),
    cover: item.match(/<enclosure[^>]*url="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&"),
  };
});

const post = wantSlug
  ? posts.find((p) => p.url.endsWith(`/p/${wantSlug}`))
  : posts.find((p) => !IS_ROUNDUP.test(p.title));
if (!post) throw new Error(wantSlug ? `no post with slug "${wantSlug}" in the feed` : "no essay found in the feed");
if (!post.cover) throw new Error(`"${post.title}" has no cover image; pin another post by slug`);

const res = await fetch(post.cover);
if (!res.ok) throw new Error(`cover download failed: ${res.status}`);
const ext = (res.headers.get("content-type") ?? "").includes("png") ? "png" : "jpg";
fs.writeFileSync(`${ROOT}/assets/previews/substack-latest.${ext}`, Buffer.from(await res.arrayBuffer()));

const { cover, ...data } = post;
fs.writeFileSync(`${ROOT}/data/substack-latest.json`, JSON.stringify(data, null, 2) + "\n");

console.log(`latest essay: "${post.title}" (${post.date})`);
if (posts[0].url !== post.url) console.log(`skipped newer roundup: "${posts[0].title}" (${posts[0].date})`);
console.log("now run: node scripts/optimize-images.mjs");
