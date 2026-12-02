import React, {
  Component,
  ErrorInfo,
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Ketcher } from 'ketcher-core';
import { AlertCircle, Check, Loader2, RefreshCw, X } from 'lucide-react';

const KetcherCanvas = React.lazy(() => import('./KetcherCanvas'));

interface ErrorBoundaryProps {
  children: ReactNode;
  onRetry: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class KetcherErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '分子结构编辑器加载失败',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Ketcher runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <div className="text-sm font-semibold text-slate-900">
            Ketcher 编辑器加载遇到问题
          </div>
          <p className="text-xs text-slate-500 max-w-md font-mono break-all">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onRetry();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            重新加载编辑器
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SeedPayload {
  molfile: string;
  smiles: string;
}

interface KetcherModalProps {
  isOpen: boolean;
  title: string;
  initialMolfile?: string;
  initialSmiles?: string;
  onClose: () => void;
  onConfirm: (result: { molfile: string; smiles: string }) => void;
}

export const KetcherModal: React.FC<KetcherModalProps> = ({
  isOpen,
  title,
  initialMolfile,
  initialSmiles,
  onClose,
  onConfirm,
}) => {
  const ketcherRef = useRef<Ketcher | null>(null);
  const [hasEverOpened, setHasEverOpened] = useState(false);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  // Track open transitions so background updates never overwrite in-progress edits
  const wasOpenRef = useRef(false);
  const pendingSeedRef = useRef<SeedPayload>({ molfile: '', smiles: '' });

  useEffect(() => {
    if (isOpen && !hasEverOpened) {
      setHasEverOpened(true);
    }
  }, [isOpen, hasEverOpened]);

  const loadSeedIntoKetcher = useCallback(
    async (ketcher: Ketcher, seed: SeedPayload) => {
      setSyncing(true);
      setError(null);
      try {
        // IMPORTANT: Preserve raw molfile WITHOUT calling .trim(), because V2000 Molfiles
        // often begin with an empty Line 1 in the mandatory 3-line header!
        const hasMolfile = Boolean(seed.molfile && seed.molfile.trim().length > 0);
        const cleanSmiles = seed.smiles?.trim() ?? '';

        if (hasMolfile) {
          try {
            await ketcher.setMolecule(seed.molfile);
            return;
          } catch (molErr) {
            console.warn(
              'Loading raw Molfile into Ketcher failed, falling back to SMILES:',
              molErr
            );
          }
        }

        if (cleanSmiles) {
          await ketcher.setMolecule(cleanSmiles);
          return;
        }

        // Blank entry: clear canvas cleanly
        try {
          await ketcher.setMolecule('');
        } catch {
          ketcher.editor?.clear?.();
        }
      } catch (err) {
        console.warn('Failed to sync structure into Ketcher:', err);
        try {
          ketcher.editor?.clear?.();
        } catch {
          // ignore
        }
      } finally {
        setSyncing(false);
      }
    },
    []
  );

  // Sync structure into Ketcher ONLY when the modal transitions from closed -> open
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!justOpened) return;

    const payload: SeedPayload = {
      molfile: initialMolfile ?? '',
      smiles: initialSmiles ?? '',
    };
    pendingSeedRef.current = payload;
    setError(null);
    setSaving(false);

    if (ketcherRef.current && ready) {
      void loadSeedIntoKetcher(ketcherRef.current, payload);
    }
  }, [isOpen, initialMolfile, initialSmiles, ready, loadSeedIntoKetcher]);

  const handleReady = useCallback(
    (ketcher: Ketcher) => {
      ketcherRef.current = ketcher;
      setReady(true);
      void loadSeedIntoKetcher(ketcher, pendingSeedRef.current);
    },
    [loadSeedIntoKetcher]
  );

  const handleConfirm = async () => {
    const ketcher = ketcherRef.current;
    if (!ketcher) {
      setError('编辑器仍在初始化中，请稍候...');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const [molfile, smiles] = await Promise.all([
        ketcher.getMolfile('v2000'),
        ketcher.getSmiles(),
      ]);
      if (!smiles.trim()) {
        setError('画布为空，请先绘制分子结构后再确认。');
        setSaving(false);
        return;
      }
      onConfirm({ molfile, smiles });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取分子结构失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  // Do not mount Ketcher WASM until user first opens the drawing modal
  if (!hasEverOpened) return null;

  return (
    <div
      aria-hidden={!isOpen}
      className={
        isOpen
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 no-print'
          : 'fixed inset-0 -z-50 flex items-center justify-center p-3 sm:p-5 opacity-0 pointer-events-none invisible no-print'
      }
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              分子结构绘制 · {title}
            </h3>
            <p className="text-xs text-slate-500">
              绘制完成后点击「确认导入」，自动解析 SMILES、分子量并反查名称与 CAS 号
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!ready || syncing || saving}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving || syncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              确认导入
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Persistent Ketcher Canvas Area */}
        <div className="flex-1 min-h-0 relative bg-white">
          <KetcherErrorBoundary
            onRetry={() => {
              ketcherRef.current = null;
              setReady(false);
              setRetryKey((k) => k + 1);
            }}
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                  <p className="text-sm font-medium">正在加载 Ketcher 化学结构编辑器...</p>
                  <p className="text-xs text-slate-400">
                    首次打开需加载 Indigo WASM 引擎，之后每次打开均秒开
                  </p>
                </div>
              }
            >
              <KetcherCanvas
                key={retryKey}
                onReady={handleReady}
                onError={(msg) => setError(msg)}
              />
            </Suspense>
          </KetcherErrorBoundary>
        </div>
      </div>
    </div>
  );
};
