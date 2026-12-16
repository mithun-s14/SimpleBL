import { Study } from '../types';

interface StudyLinkProps {
  study: Study;
  index: number;
  onAsk: (study: Study) => void;
  saved: boolean;
  onToggleSave: (study: Study) => void;
  /** dark = inside an answer panel; light = on the page */
  tone?: 'dark' | 'light';
}

const TONES = {
  dark: {
    idx: 'text-panel-faint',
    title: 'text-[#dfe2d6] hover:text-ondark-green',
    meta: 'text-panel-faint',
    btn: 'text-panel-faint hover:bg-[#23261e] hover:text-panel-text',
    on: 'text-ondark-green',
  },
  light: {
    idx: 'text-gray-400',
    title: 'text-gray-900 hover:text-brand-green',
    meta: 'text-gray-400',
    btn: 'text-gray-400 hover:bg-[#eeefe9] hover:text-gray-900',
    on: 'text-brand-green',
  },
};

export default function StudyLink({ study, index, onAsk, saved, onToggleSave, tone = 'dark' }: StudyLinkProps) {
  const t = TONES[tone];
  const btn = `w-7 h-7 grid place-items-center rounded-md transition-[transform,background-color,color] duration-150 active:scale-[0.92]`;
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)_auto_28px_28px] items-center gap-2.5 py-[7px]">
      <span className={`font-mono text-[11px] ${t.idx}`}>{String(index + 1).padStart(2, '0')}</span>
      <a
        href={study.url}
        target="_blank"
        rel="noopener noreferrer"
        title={study.title}
        className={`line-clamp-1 text-[13px] transition-colors duration-150 ${t.title}`}
      >
        {study.title}
      </a>
      <span className={`hidden sm:inline font-mono text-[11px] whitespace-nowrap ${t.meta}`}>PMID {study.pmid}</span>
      <button
        type="button"
        onClick={() => onAsk(study)}
        aria-label="Ask about this study"
        title="Ask about this study"
        className={`${btn} ${t.btn}`}
      >
        <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
          <path
            d="M2 2.5h9a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H6l-2.5 2v-2H2a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => onToggleSave(study)}
        aria-label={saved ? 'Remove from saved studies' : 'Save study'}
        aria-pressed={saved}
        className={`${btn} ${saved ? t.on : t.btn}`}
      >
        <svg width="12" height="14" viewBox="0 0 12 14" fill={saved ? 'currentColor' : 'none'}>
          <path d="M1.5 1.5h9v11L6 9.5l-4.5 3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
