import { SearchResult, ConsensusLevel, Study } from '../types';
import StudyLink from './StudyLink';

interface ResultCardProps {
  result: SearchResult;
  onAskStudy: (study: Study) => void;
  savedPmids: Set<string>;
  onToggleSave: (study: Study) => void;
}

const CONSENSUS: Record<ConsensusLevel, { label: string; pill: string; fill: string; segments: number }> = {
  strong: { label: 'Strong consensus', pill: 'bg-ondark-green/15 text-ondark-green', fill: 'bg-ondark-green', segments: 3 },
  mixed: { label: 'Mixed evidence', pill: 'bg-ondark-amber/15 text-ondark-amber', fill: 'bg-ondark-amber', segments: 2 },
  debate: { label: 'Active debate', pill: 'bg-ondark-coral/15 text-ondark-coral', fill: 'bg-ondark-coral', segments: 1 },
};

export default function ResultCard({ result, onAskStudy, savedPmids, onToggleSave }: ResultCardProps) {
  const c = CONSENSUS[result.consensus] ?? CONSENSUS.mixed;

  return (
    <div className="rounded-[14px] border border-panel-line bg-panel text-panel-text shadow-float overflow-hidden">
      <div className="px-[18px] py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${c.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${c.fill}`} />
            {c.label}
          </span>
          <span className="grid grid-cols-3 gap-[3px] w-[72px]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 rounded-sm ${i < c.segments ? c.fill : 'bg-panel-line'}`} />
            ))}
          </span>
          <span className="ml-auto font-mono text-[11px] text-panel-muted">
            {result.studies.length} {result.studies.length === 1 ? 'study' : 'studies'}
          </span>
        </div>
        <h2 className="font-display font-extrabold text-[21px] leading-tight tracking-tight mt-3 mb-2">{result.topic}</h2>
        <p className="text-[14.5px] leading-relaxed text-panel-body">{result.summary}</p>
        <p className="mt-2 text-[13px] text-panel-muted">{result.consensusNote}</p>
      </div>

      {result.perspectives.length > 0 && (
        <div className="grid sm:grid-cols-2 border-t border-panel-divider divide-y sm:divide-y-0 sm:divide-x divide-panel-divider">
          {result.perspectives.map((p, i) => (
            <section key={i} className="px-[18px] py-3.5">
              <h3 className={`text-[12.5px] font-semibold mb-1 ${p.side === 'for' ? 'text-ondark-green' : 'text-ondark-coral'}`}>
                {p.side === 'for' ? '↑' : '↓'} {p.label}
              </h3>
              <p className="text-[13px] leading-relaxed text-panel-side">{p.text}</p>
            </section>
          ))}
        </div>
      )}

      {result.studies.length > 0 && (
        <div className="border-t border-panel-divider px-[18px] py-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-panel-faint mb-1">Sources</p>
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
