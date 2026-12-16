import { SearchResult, ConsensusLevel, Study } from '../types';
import StudyLink from './StudyLink';

interface ResultCardProps {
  result: SearchResult;
  onAskStudy: (study: Study) => void;
  savedPmids: Set<string>;
  onToggleSave: (study: Study) => void;
}

const CONSENSUS: Record<ConsensusLevel, { label: string; pill: string; fill: string; segments: number }> = {
  strong: { label: 'Strong consensus', pill: 'bg-brand-green-light text-brand-green', fill: 'bg-brand-green', segments: 3 },
  mixed: { label: 'Mixed evidence', pill: 'bg-brand-amber-light text-brand-amber-dark', fill: 'bg-amber-500', segments: 2 },
  debate: { label: 'Active debate', pill: 'bg-brand-coral-light text-brand-coral-dark', fill: 'bg-brand-coral', segments: 1 },
};

export default function ResultCard({ result, onAskStudy, savedPmids, onToggleSave }: ResultCardProps) {
  const c = CONSENSUS[result.consensus] ?? CONSENSUS.mixed;

  return (
    <div className="rounded-[14px] border border-line bg-white text-gray-900 shadow-soft overflow-hidden">
      <div className="px-[18px] py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${c.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${c.fill}`} />
            {c.label}
          </span>
          <span className="grid grid-cols-3 gap-[3px] w-[72px]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 rounded-sm ${i < c.segments ? c.fill : 'bg-[#e4e5de]'}`} />
            ))}
          </span>
          <span className="ml-auto font-mono text-[11px] text-gray-500">
            {result.studies.length} {result.studies.length === 1 ? 'study' : 'studies'}
          </span>
        </div>
        <h2 className="font-display font-extrabold text-[21px] leading-tight tracking-tight mt-3 mb-2">{result.topic}</h2>
        <p className="text-[14.5px] leading-relaxed text-gray-700">{result.summary}</p>
        <p className="mt-2 text-[13px] text-gray-500">{result.consensusNote}</p>
      </div>

      {result.perspectives.length > 0 && (
        <div className="grid sm:grid-cols-2 border-t border-[#e7e8e2] divide-y sm:divide-y-0 sm:divide-x divide-[#e7e8e2]">
          {result.perspectives.map((p, i) => (
            <section key={i} className="px-[18px] py-3.5">
              <h3 className={`text-[12.5px] font-semibold mb-1 ${p.side === 'for' ? 'text-brand-green' : 'text-brand-coral'}`}>
                {p.side === 'for' ? '↑' : '↓'} {p.label}
              </h3>
              <p className="text-[13px] leading-relaxed text-gray-600">{p.text}</p>
            </section>
          ))}
        </div>
      )}

      {result.studies.length > 0 && (
        <div className="border-t border-[#e7e8e2] px-[18px] py-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-gray-400 mb-1">Sources</p>
          {result.studies.map((study, i) => (
            <StudyLink
              key={study.pmid}
              study={study}
              index={i}
              onAsk={onAskStudy}
              saved={savedPmids.has(study.pmid)}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
