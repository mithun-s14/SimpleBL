import { useEffect, useRef, useState, KeyboardEvent } from 'react';
import { ChatMessage, Study } from '../types';

interface StudyChatModalProps {
  study: Study;
  messages: ChatMessage[];
  loading: boolean;
  fullTextAvailable: boolean | null;
  onSend: (question: string) => void;
  onClose: () => void;
  inline?: boolean;
  intro?: string;
  placeholder?: string;
}

export default function StudyChatModal({
  study,
  messages,
  loading,
  fullTextAvailable,
  onSend,
  onClose,
  inline = false,
  intro,
  placeholder = 'Ask about this study…',
}: StudyChatModalProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, loading]);

  // Esc closes the modal version
  useEffect(() => {
    if (inline) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [inline, onClose]);

  const handleSend = () => {
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const assistantBubble =
    'max-w-[88%] rounded-[4px_16px_16px_16px] border border-line bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-gray-700';

  const panel = (
    <div
      role={inline ? undefined : 'dialog'}
      aria-modal={inline ? undefined : true}
      aria-label={inline ? undefined : 'Ask about this study'}
      className={`bg-surface w-full border border-line flex flex-col ${
        inline
          ? 'rounded-[14px] shadow-soft h-[70vh] animate-enter'
          : 'sm:max-w-lg rounded-t-[14px] sm:rounded-[14px] shadow-float h-[85vh] sm:h-[600px] animate-slide-up'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-[18px] py-4 border-b border-[#e7e8e2]">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold leading-snug text-gray-900 line-clamp-2">{study.title}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <span className="font-mono text-[11px] text-gray-400">PMID {study.pmid}</span>
            <a
              href={study.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-brand-green hover:underline"
            >
              PubMed ↗
            </a>
            {fullTextAvailable !== null && (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  fullTextAvailable ? 'bg-brand-green-light text-brand-green' : 'bg-[#eeefe9] text-gray-500'
                }`}
              >
                {fullTextAvailable ? 'Full text' : 'Abstract only'}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex-shrink-0 w-7 h-7 grid place-items-center rounded-md text-gray-400 transition-colors duration-150 hover:bg-[#eeefe9] hover:text-gray-900"
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-[18px] py-4 space-y-3">
        {messages.length === 0 && (
          <div className={assistantBubble}>
            {intro ?? (
              <>
                Ask me anything about this study. I'll answer from{' '}
                {fullTextAvailable ? 'the full paper' : 'its abstract'}, and say so if something isn't covered.
              </>
            )}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end animate-enter">
              <p className="max-w-[85%] rounded-[16px_16px_4px_16px] bg-brand-green px-3.5 py-2 text-[14px] font-medium text-white">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={i} className={`${assistantBubble} whitespace-pre-wrap animate-enter`}>
              {m.content}
            </div>
          )
        )}
        {loading && (
          <div className="inline-flex items-center gap-2.5 rounded-[14px] border border-line bg-white px-3.5 py-2.5 text-[13px] text-gray-500 animate-enter">
            <span className="w-3 h-3 rounded-full border-[1.5px] border-current border-t-transparent animate-spin opacity-60" />
            Reading the paper…
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-[#e7e8e2]">
        <div className="flex items-end gap-2 rounded-xl border border-line bg-white py-1.5 pr-1.5 pl-3 transition-[border-color,box-shadow] duration-150 focus-within:border-brand-green focus-within:shadow-[0_0_0_3px_rgba(27,94,32,0.14)]">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            maxLength={2000}
            aria-label={placeholder}
            rows={1}
            className="flex-1 min-w-0 resize-none bg-transparent py-1.5 text-[14px] text-gray-900 placeholder-gray-400 outline-none"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="h-8 px-3 rounded-lg bg-brand-green text-[13px] font-semibold text-white transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );

  if (inline) return panel;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#16181a]/30 backdrop-blur-[2px] px-0 sm:px-4 animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {panel}
    </div>
  );
}
