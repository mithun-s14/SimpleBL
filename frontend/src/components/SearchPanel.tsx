import { useState, useRef, useEffect, KeyboardEvent, ChangeEvent, FormEvent } from 'react';
import { SearchResult, Study } from '../types';
import ResultCard from './ResultCard';
import StudyChatModal from './StudyChatModal';
import StudyLink from './StudyLink';
import { supabase } from '../supabase';
import { useStudyChat } from '../useStudyChat';

const EXAMPLES = [
  'Is creatine worth taking?',
  'How many sets per week to build muscle?',
  'Do I need to train to failure?',
  'How much protein do I need?',
];

interface Turn {
  id: number;
  query: string;
  status: 'loading' | 'done' | 'error';
  result?: SearchResult;
  error?: string;
}

interface SearchPanelProps {
  active: boolean;
  userId: string | null;
  onRequireLogin: () => void;
}

const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function SearchPanel({ active, userId, onRequireLogin }: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastTurnRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const [turns, setTurns] = useState<Turn[]>([]);

  const [activeStudy, setActiveStudy] = useState<Study | null>(null);
  const studyChat = useStudyChat();

  const [savedStudies, setSavedStudies] = useState<Study[]>([]);
  const savedPmids = new Set(savedStudies.map((s) => s.pmid));

  useEffect(() => {
    if (!userId) {
      setSavedStudies([]);
      return;
    }
    supabase
      .from('saved_studies')
      .select('pmid, title')
      .order('saved_at', { ascending: false })
      .then(({ data }) =>
        setSavedStudies((data ?? []).map((s) => ({ ...s, url: pubmedUrl(s.pmid) })))
      );
  }, [userId]);

  // "/" jumps to the composer
  useEffect(() => {
    if (!active) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      e.preventDefault();
      textareaRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);

  // Bring the newest question (and later its answer) into view
  const lastTurn = turns[turns.length - 1];
  useEffect(() => {
    if (!lastTurn) return;
    lastTurnRef.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [lastTurn?.id, lastTurn?.status]);

  const handleToggleSave = async (study: Study) => {
    if (!userId) {
      onRequireLogin();
      return;
    }
    const wasSaved = savedPmids.has(study.pmid);
    const prev = savedStudies;
    setSavedStudies(wasSaved ? prev.filter((s) => s.pmid !== study.pmid) : [study, ...prev]);
    const { error } = wasSaved
      ? await supabase.from('saved_studies').delete().eq('pmid', study.pmid)
      : await supabase.from('saved_studies').upsert({ pmid: study.pmid, title: study.title.slice(0, 500) });
    if (error) setSavedStudies(prev);
  };

  const updateTurn = (id: number, patch: Partial<Turn>) =>
    setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const search = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const id = nextId.current++;
    setTurns((prev) => [...prev, { id, query: q, status: 'loading' }]);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      const res = await fetch(`${apiBase}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? 'Could not load results.');
      }
      updateTurn(id, { status: 'done', result: (await res.json()) as SearchResult });
    } catch (err) {
      updateTurn(id, {
        status: 'error',
        error: err instanceof Error ? err.message : 'Could not load results. Please try again.',
      });
    }
  };

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    search(query);
    setQuery('');
    requestAnimationFrame(resizeTextarea);
  };

  const handleQueryChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setQuery(e.target.value);
    resizeTextarea();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <>
      <main className="relative max-w-thread mx-auto px-6 pt-2 pb-48">
        {turns.length === 0 ? (
          <section className="pt-[7vh] animate-enter">
            <img
              src={`${import.meta.env.BASE_URL}simplebl_logo.png`}
              alt=""
              className="w-16 h-16 mix-blend-multiply"
            />
            <h1 className="font-display font-extrabold text-[clamp(30px,5vw,42px)] leading-[1.05] tracking-[-0.035em] text-gray-900 mt-4 mb-2">
              Ask about lifting.
              <br />
              <span className="text-brand-green">Get the studies, both sides.</span>
            </h1>
            <p className="text-[15px] text-gray-500 mb-7">
              Every answer is built from PubMed abstracts and rated by how much researchers agree.
            </p>
            <div className="rounded-[14px] border border-line bg-surface shadow-soft overflow-hidden divide-y divide-[#e7e8e2]">
              {EXAMPLES.map((q) => (
                <button
                  key={q}
                  onClick={() => search(q)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-[13px] text-left text-[15px] text-gray-900 transition-colors duration-150 hover:bg-[#eeefe9]"
                >
                  {q}
                  <span className="text-gray-400" aria-hidden="true">→</span>
                </button>
              ))}
            </div>

            {savedStudies.length > 0 && (
              <div className="mt-8">
                <p className="font-mono text-[11px] uppercase tracking-wider text-gray-400 mb-2">
                  Your saved studies
                </p>
                <div className="rounded-[14px] border border-line bg-surface shadow-soft px-4 py-2">
                  {savedStudies.map((study, i) => (
                    <StudyLink
                      key={study.pmid}
                      tone="light"
                      study={study}
                      index={i}
                      onAsk={setActiveStudy}
                      saved
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          turns.map((turn, i) => {
            const isLast = i === turns.length - 1;
            return (
              <div key={turn.id} ref={isLast ? lastTurnRef : undefined} className="my-7 scroll-mt-4">
                <div className="flex justify-end mb-3.5 animate-enter">
                  <p className="max-w-[80%] bg-brand-green text-white font-semibold px-3.5 py-2 rounded-[16px_16px_4px_16px]">
                    {turn.query}
                  </p>
                </div>

                {turn.status === 'loading' && (
                  <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-[14px] border border-panel-line bg-panel text-panel-muted text-[13px] shadow-float animate-enter">
                    <span className="w-3 h-3 rounded-full border-[1.5px] border-current border-t-transparent animate-spin opacity-60" />
                    Searching PubMed…
                  </div>
                )}

                {turn.status === 'error' && (
                  <div className="rounded-[14px] border border-panel-line bg-panel px-[18px] py-4 shadow-float animate-enter">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ondark-coral mb-1.5">
                      No answer
                    </p>
                    <p className="text-[14.5px] text-panel-body">{turn.error}</p>
                  </div>
                )}

                {turn.status === 'done' && turn.result && (
                  <div className="animate-enter">
                    <ResultCard
                      result={turn.result}
                      onAskStudy={setActiveStudy}
                      savedPmids={savedPmids}
                      onToggleSave={handleToggleSave}
                    />
                  </div>
                )}

                {isLast && turn.status !== 'loading' && (
                  <div className="flex flex-wrap gap-2 mt-3 animate-enter">
                    {EXAMPLES.filter((q) => q !== turn.query).slice(0, 3).map((q) => (
                      <button
                        key={q}
                        onClick={() => search(q)}
                        className="px-3 py-1.5 rounded-full border border-line text-[13px] text-gray-900 transition-[transform,border-color] duration-150 hover:border-brand-green active:scale-[0.97]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </main>

      {/* Composer, docked to the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-10 px-6 pt-4 pb-6 bg-gradient-to-t from-page from-55% to-page/0">
        <form
          onSubmit={submit}
          className="max-w-[752px] mx-auto bg-surface border border-line rounded-[14px] shadow-dock transition-[border-color,box-shadow] duration-150 focus-within:border-brand-green focus-within:shadow-[0_0_0_3px_rgba(27,94,32,0.14),0_16px_40px_rgba(0,0,0,0.12)]"
        >
          <div className="flex items-end gap-2 py-2 pr-2 pl-4">
            <textarea
              ref={textareaRef}
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={1000}
              aria-label="Ask a question"
              placeholder={turns.length ? 'Ask a follow-up or a new question…' : 'Ask about training, nutrition, recovery…'}
              className="flex-1 min-w-0 max-h-40 py-[7px] bg-transparent text-[15px] text-gray-900 placeholder-gray-400 outline-none resize-none leading-normal"
            />
            <button
              type="submit"
              disabled={!query.trim()}
              className="h-[34px] px-3.5 rounded-lg bg-brand-green text-white font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-40"
            >
              Ask
            </button>
          </div>
          <div className="flex gap-4 px-4 py-2 border-t border-[#e7e8e2] font-mono text-[11px] text-gray-400">
            <span><b className="font-medium text-gray-500">↵</b> ask</span>
            <span className="hidden sm:inline"><b className="font-medium text-gray-500">/</b> focus</span>
            <span className="ml-auto">Answers from PubMed abstracts</span>
          </div>
        </form>
      </div>

      {activeStudy && (
        <StudyChatModal
          study={activeStudy}
          messages={studyChat.chats[activeStudy.pmid] ?? []}
          loading={studyChat.loading}
          fullTextAvailable={studyChat.fullText[activeStudy.pmid] ?? null}
          onSend={(q) => studyChat.send(activeStudy.pmid, q)}
          onClose={() => setActiveStudy(null)}
        />
      )}
    </>
  );
}
