import React, { useMemo } from 'react';
import { ReactionProtocol } from '../types/eln';
import { composeReactionSchemeSvg } from '../lib/schemeComposer';

interface ReactionSchemeProps {
  protocol: ReactionProtocol;
}

export const ReactionScheme: React.FC<ReactionSchemeProps> = ({ protocol }) => {
  const composed = useMemo(() => composeReactionSchemeSvg(protocol), [protocol]);

  // Allow gentle fit-to-width for compact single-row schemes (<= 760px);
  // keep full crisp bond length with horizontal scroll only for ultra-wide structures.
  const canFit = composed.width <= 760;

  return (
    <div className="w-full overflow-x-auto">
      <div
        className={`mx-auto w-fit [&>svg]:block ${
          canFit ? '[&>svg]:max-w-full [&>svg]:h-auto' : '[&>svg]:max-w-none'
        }`}
        dangerouslySetInnerHTML={{ __html: composed.svg }}
      />
    </div>
  );
};
