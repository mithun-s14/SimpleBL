const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const TOOL_PARAMS = 'tool=simplebl&email=contact@simplebl.app';

export interface PubMedAbstract {
  pmid: string;
  title: string;
  authors: string;
  year: string;
  abstract: string;
}

const STOP_WORDS = new Set([
  'how', 'many', 'much', 'should', 'i', 'a', 'an', 'the', 'is', 'are', 'was',
  'were', 'what', 'when', 'where', 'why', 'which', 'who', 'do', 'does', 'did',
  'can', 'could', 'would', 'will', 'to', 'for', 'in', 'on', 'at', 'by', 'with',
  'from', 'my', 'your', 'their', 'its', 'of', 'and', 'or', 'but', 'not', 'be',
  'been', 'being', 'have', 'has', 'had', 'it', 'this', 'that', 'these', 'those',
  'if', 'then', 'than', 'so', 'as', 'up', 'out', 'about', 'into', 'per',
  'get', 'make', 'need', 'want', 'use', 'know', 'think', 'try', 'me', 'we',
  // Vague qualifiers that add noise without search signal
  'optimal', 'best', 'good', 'ideal', 'better', 'effective', 'important',
  'increase', 'improve', 'affect', 'impact', 'effect', 'benefit',
  'contribute', 'cause', 'lead', 'really', 'actually',
]);

// Users and papers use different words for the same idea ("hypertrophy" vs
// "muscle mass"). Each keyword found here is searched as an OR group of its synonyms.
const SYNONYMS: Record<string, string[]> = {
  hypertrophy: ['hypertrophy', '"muscle mass"', '"lean mass"', '"fat-free mass"', '"muscle growth"'],
  muscle: ['muscle', 'muscular', '"skeletal muscle"'],
  intake: ['intake', 'supplementation', 'ingestion', 'dietary'],
  consumption: ['consumption', 'intake', 'ingestion', 'dietary'],
  strength: ['strength', '"maximal strength"', '"one-repetition maximum"'],
  power: ['power', '"power output"'],
  endurance: ['endurance', 'aerobic', '"time trial"'],
  recovery: ['recovery', '"muscle damage"', 'soreness'],
  sleep: ['sleep', '"sleep deprivation"', '"sleep duration"'],
  dose: ['dose', 'dosage', 'dose-response'],
  fat: ['fat', 'adiposity', '"body fat"', '"fat mass"'],
  weight: ['weight', '"body mass"'],
};

// Strip conversational language down to PubMed-friendly keywords
function extractKeywords(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/\w+n['’]t\b/g, ' ') // drop negated contractions ("aren't" would leave "aren")
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return words.slice(0, 7);
}

// Turn keywords into PubMed syntax, e.g. protein AND (intake OR supplementation ...)
function buildKeywordClause(keywords: string[]): string {
  return keywords
    .map((w) => (SYNONYMS[w] ? `(${SYNONYMS[w].join(' OR ')})` : w))
    .join(' AND ');
}

const MAX_RESULTS = 8;

// If the strict search finds fewer than this, top up with the broader search
const MIN_STRICT_RESULTS = 4;

const DOMAIN_FILTER =
  '(exercise OR "resistance training" OR "strength training" OR "muscle hypertrophy" OR nutrition OR supplementation OR recovery OR athlete)';

// Keep human studies only. The NOT clause drops animal-only papers but keeps
// papers tagged with both humans and animals.
const HUMAN_FILTER = '(humans[MeSH Terms] NOT (animals[MeSH Terms] NOT humans[MeSH Terms]))';

// Higher-quality study designs for the strict pass
const STUDY_DESIGN_FILTER =
  '(meta-analysis[pt] OR systematic review[pt] OR randomized controlled trial[pt] OR review[pt])';

// Narrow to human fitness science. Strict mode also requires a strong study design.
function enhanceQuery(keywords: string[], strict: boolean): string {
  const base = `(${buildKeywordClause(keywords)}) AND ${DOMAIN_FILTER} AND ${HUMAN_FILTER}`;
  return strict ? `${base} AND ${STUDY_DESIGN_FILTER}` : base;
}

const MIN_KEYWORDS = 2;

// Strict search first (human + strong designs). If it comes back thin, fill the
// remaining slots from the broader human-only search, without duplicates.
// If nothing matches every keyword, drop trailing keywords and retry.
// ponytail: assumes earlier words matter more; up to 2 extra NCBI calls per dropped word.
async function searchPmids(query: string): Promise<string[]> {
  const keywords = extractKeywords(query);
  for (let n = keywords.length; n >= Math.min(MIN_KEYWORDS, keywords.length); n--) {
    const kw = keywords.slice(0, n);
    if (n < keywords.length) await new Promise((r) => setTimeout(r, 340));
    const strict = await esearch(enhanceQuery(kw, true));
    console.log(`[pubmed] strict esearch (${kw.join(' ')}) returned ${strict.length} PMIDs`);
    if (strict.length >= MIN_STRICT_RESULTS) return strict;

    // Respect NCBI's 3 req/sec limit between calls
    await new Promise((r) => setTimeout(r, 340));
    const broad = await esearch(enhanceQuery(kw, false));
    console.log(`[pubmed] broad esearch returned ${broad.length} PMIDs`);

    const merged = [...strict];
    for (const pmid of broad) {
      if (merged.length >= MAX_RESULTS) break;
      if (!merged.includes(pmid)) merged.push(pmid);
    }
    if (merged.length > 0) return merged;
  }
  return [];
}

// Decode XML entities (named + numeric like &#xf8; / &#248;) and strip tags
export function decodeEntities(str: string): string {
  return str
    .replace(/<[^>]+>/g, ' ')  // strip tags first, so decoded "<" / ">" in text survive
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')    // last, so "&amp;lt;" stays "&lt;"
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchWithRetry(url: string, retries = 1, delayMs = 400): Promise<Response> {
  try {
    return await fetchWithTimeout(url);
  } catch (err) {
    if (retries <= 0) throw err;
    await new Promise((r) => setTimeout(r, delayMs));
    return fetchWithRetry(url, retries - 1, delayMs * 2);
  }
}

async function esearch(pubmedQuery: string): Promise<string[]> {
  const term = encodeURIComponent(pubmedQuery);
  const url = `${EUTILS}/esearch.fcgi?db=pubmed&term=${term}&retmax=${MAX_RESULTS}&retmode=json&sort=relevance&${TOOL_PARAMS}`;
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`esearch ${res.status}`);
  const data = (await res.json()) as { esearchresult: { idlist: string[] } };
  return data.esearchresult.idlist ?? [];
}

// Parse a single <PubmedArticle> XML fragment (everything after the opening tag)
function parseArticle(article: string): PubMedAbstract | null {
  const pmidMatch = article.match(/<PMID[^>]*>(\d+)<\/PMID>/);
  if (!pmidMatch) return null;
  const pmid = pmidMatch[1];

  const titleMatch = article.match(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/);
  const title = titleMatch ? decodeEntities(titleMatch[1]) : 'Untitled';

  const lastNameMatch = article.match(/<LastName>([^<]+)<\/LastName>/);
  const authors = lastNameMatch ? `${decodeEntities(lastNameMatch[1])} et al.` : 'Unknown authors';

  const yearMatch = article.match(/<Year>(\d{4})<\/Year>/);
  const year = yearMatch ? yearMatch[1] : '';

  // Structured abstracts have multiple <AbstractText> elements; join them
  const abstractParts: string[] = [];
  const abstractRegex = /<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g;
  let m: RegExpExecArray | null;
  while ((m = abstractRegex.exec(article)) !== null) {
    abstractParts.push(decodeEntities(m[1]));
  }
  const abstract = abstractParts.join(' ');

  return abstract ? { pmid, title, authors, year, abstract } : null;
}

async function efetch(pmids: string[]): Promise<PubMedAbstract[]> {
  const url = `${EUTILS}/efetch.fcgi?db=pubmed&id=${pmids.join(',')}&rettype=abstract&retmode=xml&${TOOL_PARAMS}`;
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`efetch ${res.status}`);
  const xml = await res.text();

  // Split by article boundary so we process each paper independently
  const articles = xml.split(/<PubmedArticle[\s>]/);
  const results: PubMedAbstract[] = [];

  for (const article of articles.slice(1)) {
    const parsed = parseArticle(article);
    if (parsed) results.push(parsed);
  }

  return results;
}

// Fetch a single article by PMID — returns null if not found or on failure
export async function fetchArticleByPmid(pmid: string): Promise<PubMedAbstract | null> {
  try {
    const results = await efetch([pmid]);
    return results[0] ?? null;
  } catch (err) {
    console.warn(`[pubmed] fetchArticleByPmid(${pmid}) failed:`, err);
    return null;
  }
}

export function buildContextBlock(abstracts: PubMedAbstract[]): string {
  if (abstracts.length === 0) return '';

  const entries = abstracts
    .map(
      (a, i) =>
        `[${i + 1}] PMID: ${a.pmid}
Title: ${a.title}
Authors: ${a.authors}${a.year ? ` (${a.year})` : ''}
URL: https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/
Abstract: ${a.abstract}`
    )
    .join('\n\n');

  return `=== RETRIEVED PUBMED LITERATURE ===\n\n${entries}\n\n=== END OF RETRIEVED LITERATURE ===`;
}

// Top-level function — never throws. Returns [] on any failure.
export async function fetchPubMedAbstracts(query: string): Promise<PubMedAbstract[]> {
  console.log(`[pubmed] searching for: "${query.slice(0, 80)}"`);
  try {
    const pmids = await searchPmids(query);
    console.log(`[pubmed] using ${pmids.length} PMIDs:`, pmids);
    if (pmids.length === 0) return [];

    // Respect NCBI's 3 req/sec limit between the two calls
    await new Promise((r) => setTimeout(r, 340));

    const abstracts = await efetch(pmids);
    console.log(`[pubmed] retrieved ${abstracts.length} abstracts`);
    return abstracts;
  } catch (err) {
    console.warn('[pubmed] fetch failed, proceeding without context:', err);
    return [];
  }
}