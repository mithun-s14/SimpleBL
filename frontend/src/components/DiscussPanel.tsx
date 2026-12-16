import { FormEvent, useState } from 'react';
import { Study } from '../types';
import StudyChatModal from './StudyChatModal';
import { useStudyChat } from '../useStudyChat';

const STARTERS = [
  'What are the biggest limitations of this study?',
  'Argue against its main conclusion.',
  'Does this apply to trained lifters?',
];

export default function DiscussPanel() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Study[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<Study | null>(null);
  const chat = useStudyChat('debate');

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      const res = await fetch(`${apiBase}/api/studies/search?q=${encodeURIComponent(query.trim())}`);
      if (!res.ok) throw new Error('Search failed. Please try again.');
      const studies = (await res.json()) as Study[];
      // A PMID lookup that hits goes straight to the conversation
      if (/^\d+$/.test(query.trim()) && studies.length === 1) setActive(studies[0]);
      setResults(studies);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (active) {
    const messages = chat.chats[active.pmid] ?? [];
    return (
      <div className="space-y-3">
        <button
          onClick={() => setActive(null)}
          className="text-[13px] text-gray-500 transition-colors duration-150 hover:text-gray-900"
        >
          ← Back to results
        </button>
        <StudyChatModal
          inline
          study={active}
          messages={messages}
          loading={chat.loading}
          fullTextAvailable={chat.fullText[active.pmid] ?? null}
          onSend={(q) => chat.send(active.pmid, q)}
          onClose={() => setActive(null)}
          placeholder="Make a point, challenge a finding, or ask a question…"
          intro="Debate this study with me. I'll back points the paper supports, push back on ones it doesn't, and flag its limitations, using only what the paper says."
        />
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((s) => (
              <button
                key={s}
                onClick={() => chat.send(active.pmid, s)}
                className="px-3 py-1.5 rounded-full border border-line text-[13px] text-gray-900 transition-[transform,border-color] duration-150 hover:border-brand-green active:scale-[0.97]"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="pt-[4vh] animate-enter">
      <h1 className="font-display font-extrabold text-[clamp(28px,4.5vw,38px)] leading-[1.05] tracking-[-0.035em] text-gray-900 mb-2">
        Discuss a study.
        <br />
        <span className="text-brand-green">Push back on the evidence.</span>
      </h1>
      <p className="text-[15px] text-gray-500 mb-6">
        Find a paper by keyword or PMID, then argue with it. Answers stick to what the paper says.
      </p>

      <form
        onSubmit={search}
        className="flex items-center gap-2 rounded-[14px] border border-line bg-surface py-2 pr-2 pl-4 shadow-soft transition-[border-color,box-shadow] duration-150 focus-within:border-brand-green focus-within:shadow-[0_0_0_3px_rgba(27,94,32,0.14)]"
      >
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="flex-none text-gray-400" aria-hidden="true">
          <path d="M6.5 11.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM13 13l-2.5-2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a study or enter a PMID…"
          aria-label="Search for a study or enter a PMID"
          maxLength={300}
          className="flex-1 min-w-0 bg-transparent py-1.5 text-[15px] text-gray-900 placeholder-gray-400 outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="h-[34px] px-3.5 rounded-lg bg-brand-green font-semibold text-white transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-40"
        >
          Find
        </button>
      </form>

      <div className="mt-5">
        {loading && (
          <div className="inline-flex items-center gap-2.5 rounded-[14px] border border-panel-line bg-panel px-4 py-3 text-[13px] text-panel-muted shadow-float animate-enter">
            <span className="w-3 h-3 rounded-full border-[1.5px] border-current border-t-transparent animate-spin opacity-60" />
            Searching PubMed…
          </div>
        )}
        {error && (
          <div className="rounded-[14px] border border-panel-line bg-panel px-[18px] py-4 shadow-float animate-enter">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ondark-coral mb-1.5">Search failed</p>
            <p className="text-[14.5px] text-panel-body">{error}</p>
          </div>
        )}
        {results && results.length === 0 && (
          <p className="text-[14px] text-gray-500">No studies found. Try different keywords or a PMID.</p>
        )}
        {results && results.length > 0 && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-wider text-gray-400 mb-2">
              {results.length} {results.length === 1 ? 'study' : 'studies'}
            </p>
            <ul className="rounded-[14px] border border-line bg-surface shadow-soft overflow-hidden divide-y divide-[#e7e8e2] animate-enter">
              {results.map((s) => (
                <li key={s.pmid}>
                  <button
                    onClick={() => setActive(s)}
                    className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#eeefe9]"
                  >
                    <span>
                      <span className="block text-[14px] leading-snug text-gray-900">{s.title}</span>
                      <span className="block font-mono text-[11px] text-gray-400 mt-1">PMID {s.pmid}</span>
                    </span>
                    <span className="text-gray-400" aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
