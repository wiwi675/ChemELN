import React, { useCallback, useMemo, useRef } from 'react';
import { Editor } from 'ketcher-react';
import { StandaloneStructServiceProvider } from 'ketcher-standalone';
import type { Ketcher } from 'ketcher-core';
import 'ketcher-react/dist/index.css';

interface KetcherCanvasProps {
  onReady: (ketcher: Ketcher) => void;
  onError: (message: string) => void;
}

/**
 * Persistent single-instance Ketcher canvas.
 * Wrapped in React.memo with ref-stabilized callbacks so <Editor /> receives
 * strictly immutable props for its entire lifetime and never triggers re-init.
 */
const KetcherCanvas: React.FC<KetcherCanvasProps> = React.memo(
  ({ onReady, onError }) => {
    const structServiceProvider = useMemo(
      () => new StandaloneStructServiceProvider(),
      []
    );
    const readyCalledRef = useRef(false);
    const onReadyRef = useRef(onReady);
    const onErrorRef = useRef(onError);
    onReadyRef.current = onReady;
    onErrorRef.current = onError;

    const handleError = useCallback((msg: string) => {
      onErrorRef.current(msg);
    }, []);

    const handleInit = useCallback((ketcher: Ketcher) => {
      if (readyCalledRef.current) return;
      readyCalledRef.current = true;
      onReadyRef.current(ketcher);
    }, []);

    return (
      <div className="w-full h-full relative ketcher-wrapper">
        <Editor
          staticResourcesUrl=""
          structServiceProvider={structServiceProvider}
          disableMacromoleculesEditor={true}
          errorHandler={handleError}
          onInit={handleInit}
        />
      </div>
    );
  }
);

KetcherCanvas.displayName = 'KetcherCanvas';

export default KetcherCanvas;
