// Require a computing category and a deep-learning term in the paper's title.
const fields = ['cs.LG', 'cs.CV', 'cs.CL', 'cs.NE', 'stat.ML'].map(field => 'cat:' + field);
const terms = ['deep learning', 'neural network', 'transformer', 'diffusion model', 'large language model', 'vision-language model'].map(term => `ti:"${term}"`);

export async function GET() {
  const query = new URLSearchParams({
    search_query: `(${fields.join(' OR ')}) AND (${terms.join(' OR ')})`,
    sortBy: 'submittedDate',
    sortOrder: 'descending',
    max_results: '5',
  });
  try {
    const feed = await fetch(`https://export.arxiv.org/api/query?${query}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    });
    if (feed.ok) {
      const xml = await feed.text();
      if (xml.includes('<feed ') && !xml.includes('http://arxiv.org/api/errors')) {
        return new Response(xml, {
          headers: { 'Content-Type': 'application/atom+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
        });
      }
    }
  } catch {
    // Local editions stay readable when the external service is unavailable.
  }
  return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
