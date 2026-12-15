import { useLayoutEffect, useState } from 'react';
import { getInitialHomeSelection, sameSelection, selectHomeChannel } from '@/features/home/homeSelection';
import type { HomeSampleCandidate } from '@/features/home/homeSamples';
import HomeSamplePlan from './HomeSamplePlan';

/** Whole precomputed menus, including quantities, remain readable without JS. */
export default function HomeSamplePlans({ candidates, initialId }: { candidates: HomeSampleCandidate[]; initialId?: string }) {
  const ids = candidates.map(candidate => candidate.id);
  const signature = JSON.stringify(ids);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => getInitialHomeSelection('sample', ids, initialId));

  useLayoutEffect(() => {
    const next = selectHomeChannel('sample', JSON.parse(signature) as string[], { preferredId: initialId });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronize rotated sample group from browser storage after hydration.
    setSelectedIds(previous => sameSelection(previous, next) ? previous : next);
  }, [signature, initialId]);

  const activeCandidate = candidates.find(candidate => selectedIds.includes(candidate.id))
    ?? candidates.find(candidate => candidate.id === initialId)
    ?? candidates[0]
    ?? null;

  return (
    <div id="home-sample-list">
      {activeCandidate && <div key={activeCandidate.id} className="pm-sample-item" data-sample-id={activeCandidate.id}>
        <HomeSamplePlan plan={activeCandidate.plan} headingId={`home-sample-${activeCandidate.id}`} />
      </div>}
    </div>
  );
}
