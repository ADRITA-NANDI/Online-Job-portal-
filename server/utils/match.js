// Job Match Score: seeker skills vs job skills
const norm = (s) =>
  String(s).toLowerCase().trim().replace(/\s+/g, " ").replace(/^(.{3,}?)(\.?js)$/, "$1");

export function matchScore(seekerSkills, job) {
  const mine = [...new Set((seekerSkills || []).map(norm).filter(Boolean))];
  if (!mine.length || !job) return null;

  const required = [...new Set((job.skills || []).map(norm).filter(Boolean))];

  // Job-e skills dewa thakle: skills milano
  if (required.length) {
    const matched = required.filter((r) => mine.includes(r));
    const missing = required.filter((r) => !mine.includes(r));
    return { score: Math.round((matched.length / required.length) * 100), matched, missing };
  }

  // Skills dewa na thakle: title/description/requirements text-e khuje dekha
  const text = norm(`${job.title || ""} ${job.description || ""} ${job.requirements || ""}`);
  const matched = mine.filter((m) => text.includes(m));
  return { score: Math.min(100, Math.round((matched.length / mine.length) * 100)), matched, missing: [] };
}