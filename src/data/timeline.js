// The timeline's "present" is worked out when the page loads, so nobody has
// to bump an end year by hand. In timeline.json an entry that is still
// running has "end": null; here it is given today's date as a decimal year,
// and the whole chart ends there too.
import raw from "./timeline.json";

const today = new Date();
const now =
  today.getFullYear() + (today.getMonth() + (today.getDate() - 1) / 31) / 12;

export default {
  ...raw,
  endYear: now,
  entries: raw.entries.map((e) => (e.end == null ? { ...e, end: now } : e)),
};
