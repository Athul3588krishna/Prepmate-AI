const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'to', 'of', 'for',
  'with', 'by', 'from', 'as', 'that', 'this', 'it', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could',
  'can', 'may', 'might', 'must', 'about', 'into', 'over', 'after', 'before', 'between',
  'you', 'your', 'we', 'our', 'they', 'their', 'what', 'how', 'why', 'when', 'where',
]);

export function extractKeywords(text, limit = 15) {
  if (!text) return [];
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s+#.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const freq = new Map();
  for (const w of words) {
    freq.set(w, (freq.get(w) || 0) + 1);
  }

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

export function chunkText(text, chunkSize = 650, overlap = 100) {
  const cleaned = (text || '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const chunks = [];
  let start = 0;
  let index = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push({
        index,
        text: slice,
        keywords: extractKeywords(slice, 10),
      });
      index += 1;
    }
    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }

  return chunks;
}

export function parseSlides(text) {
  const cleaned = (text || '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  // Split by explicit Slide markers or horizontal rules / form-feeds
  const rawSections = cleaned
    .split(/(?:^|\n)(?:---\s*|===+\s*|Slide\s+\d+[:.\-\s]*)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const sections = rawSections.length > 1 ? rawSections : cleaned.split(/\n{3,}/).filter((s) => s.trim());

  return sections.map((section, idx) => {
    const lines = section.split('\n').map((l) => l.trim()).filter(Boolean);
    const title = lines[0]?.replace(/^#+\s*/, '').slice(0, 100) || `Slide ${idx + 1}`;
    return {
      slideNumber: idx + 1,
      title,
      content: section,
    };
  });
}

export function retrieveRelevantChunks(resources = [], query = '', topK = 4) {
  const queryTerms = new Set(extractKeywords(query, 20));
  const scored = [];

  for (const res of resources) {
    const chunks = res.chunks || [];
    for (const chunk of chunks) {
      let score = 0;
      const chunkLower = chunk.text.toLowerCase();
      for (const term of queryTerms) {
        if (chunkLower.includes(term)) {
          score += 2;
        }
        if (chunk.keywords?.includes(term)) {
          score += 1;
        }
      }
      scored.push({
        resourceTitle: res.title,
        resourceType: res.type,
        text: chunk.text,
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topK);

  // If no query overlap, still return the first chunk of each resource for baseline context
  if (top.length === 0 && resources.length > 0) {
    return resources
      .filter((r) => r.chunks?.length > 0)
      .slice(0, topK)
      .map((r) => ({
        resourceTitle: r.title,
        resourceType: r.type,
        text: r.chunks[0].text,
        score: 0,
      }));
  }

  return top;
}
