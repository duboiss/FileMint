import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { Maximize2, ArrowRight } from 'lucide-react';
import { MIN_DIMENSION, MAX_DIMENSION, clampDimension } from './helpers';

export const ResizeTab: React.FC = () => {
  const { imageOptions, setImageOptions, files, activePreviewIndex, preview, t } =
    useFileMintStore();

  const activeFile = files[activePreviewIndex];
  const resizeType = Object.keys(imageOptions.resize_mode)[0] || 'None';

  const isRotated = ((imageOptions.rotation || 0) % 180) !== 0;
  const rawW = activeFile?.width || preview?.original_width || 0;
  const rawH = activeFile?.height || preview?.original_height || 0;
  const baseW = isRotated ? rawH : rawW;
  const baseH = isRotated ? rawW : rawH;

  let calculatedW = baseW;
  let calculatedH = baseH;

  if (imageOptions.resize_mode.Percentage?.percent) {
    const p = (imageOptions.resize_mode.Percentage.percent || 100) / 100;
    calculatedW = clampDimension(Math.round(baseW * p));
    calculatedH = clampDimension(Math.round(baseH * p));
  } else if (imageOptions.resize_mode.MaxBounds) {
    const maxW = clampDimension(imageOptions.resize_mode.MaxBounds.max_width || 1920);
    const maxH = clampDimension(imageOptions.resize_mode.MaxBounds.max_height || 1080);
    if (baseW > 0 && baseH > 0) {
      const factorW = maxW / baseW;
      const factorH = maxH / baseH;
      const factor = Math.min(factorW, factorH);
      if (!imageOptions.do_not_upscale || factor < 1.0) {
        calculatedW = clampDimension(Math.round(baseW * factor));
        calculatedH = clampDimension(Math.round(baseH * factor));
      }
    }
  } else if (imageOptions.resize_mode.Exact) {
    calculatedW = clampDimension(imageOptions.resize_mode.Exact.width || baseW);
    calculatedH = clampDimension(imageOptions.resize_mode.Exact.height || baseH);
  }

  const liveW = preview?.new_width ? clampDimension(preview.new_width) : calculatedW;
  const liveH = preview?.new_height ? clampDimension(preview.new_height) : calculatedH;
  const hasDimensionChange = (liveW !== baseW || liveH !== baseH) && baseW > 0 && baseH > 0;

  const handleMaxBoundWidthChange = (valStr: string) => {
    if (valStr === '') {
      setImageOptions({
        resize_mode: {
          MaxBounds: {
            max_width: 0,
            max_height: imageOptions.resize_mode.MaxBounds?.max_height || 1080,
          },
        },
      });
      return;
    }
    let w = parseInt(valStr, 10);
    if (isNaN(w)) return;
    if (w > MAX_DIMENSION) w = MAX_DIMENSION;
    if (w < 0) w = 0;

    let newH = imageOptions.resize_mode.MaxBounds?.max_height || 1080;
    if (imageOptions.maintain_aspect_ratio && w > 0) {
      if (baseW > 0 && baseH > 0) {
        newH = clampDimension(Math.round(w * (baseH / baseW)));
      } else if (newH > 0) {
        const curW = imageOptions.resize_mode.MaxBounds?.max_width || 1920;
        if (curW > 0) {
          newH = clampDimension(Math.round(w * (newH / curW)));
        }
      }
    }

    setImageOptions({
      resize_mode: {
        MaxBounds: {
          max_width: w,
          max_height: newH,
        },
      },
    });
  };

  const handleMaxBoundHeightChange = (valStr: string) => {
    if (valStr === '') {
      setImageOptions({
        resize_mode: {
          MaxBounds: {
            max_width: imageOptions.resize_mode.MaxBounds?.max_width || 1920,
            max_height: 0,
          },
        },
      });
      return;
    }
    let h = parseInt(valStr, 10);
    if (isNaN(h)) return;
    if (h > MAX_DIMENSION) h = MAX_DIMENSION;
    if (h < 0) h = 0;

    let newW = imageOptions.resize_mode.MaxBounds?.max_width || 1920;
    if (imageOptions.maintain_aspect_ratio && h > 0) {
      if (baseW > 0 && baseH > 0) {
        newW = clampDimension(Math.round(h * (baseW / baseH)));
      } else if (newW > 0) {
        const curH = imageOptions.resize_mode.MaxBounds?.max_height || 1080;
        if (curH > 0) {
          newW = clampDimension(Math.round(h * (newW / curH)));
        }
      }
    }

    setImageOptions({
      resize_mode: {
        MaxBounds: {
          max_width: newW,
          max_height: h,
        },
      },
    });
  };

  const handleExactWidthChange = (valStr: string) => {
    if (valStr === '') {
      setImageOptions({
        resize_mode: {
          Exact: {
            width: 0,
            height: imageOptions.resize_mode.Exact?.height || 0,
          },
        },
      });
      return;
    }
    let w = parseInt(valStr, 10);
    if (isNaN(w)) return;
    if (w > MAX_DIMENSION) w = MAX_DIMENSION;
    if (w < 0) w = 0;

    let newH = imageOptions.resize_mode.Exact?.height || 0;
    if (imageOptions.maintain_aspect_ratio && w > 0) {
      if (baseW > 0 && baseH > 0) {
        newH = clampDimension(Math.round(w * (baseH / baseW)));
      } else if (newH > 0) {
        const curW = imageOptions.resize_mode.Exact?.width || 0;
        if (curW > 0) {
          newH = clampDimension(Math.round(w * (newH / curW)));
        }
      }
    }

    setImageOptions({
      resize_mode: {
        Exact: {
          width: w,
          height: newH,
        },
      },
    });
  };

  const handleExactHeightChange = (valStr: string) => {
    if (valStr === '') {
      setImageOptions({
        resize_mode: {
          Exact: {
            width: imageOptions.resize_mode.Exact?.width || 0,
            height: 0,
          },
        },
      });
      return;
    }
    let h = parseInt(valStr, 10);
    if (isNaN(h)) return;
    if (h > MAX_DIMENSION) h = MAX_DIMENSION;
    if (h < 0) h = 0;

    let newW = imageOptions.resize_mode.Exact?.width || 0;
    if (imageOptions.maintain_aspect_ratio && h > 0) {
      if (baseW > 0 && baseH > 0) {
        newW = clampDimension(Math.round(h * (baseW / baseH)));
      } else if (newW > 0) {
        const curH = imageOptions.resize_mode.Exact?.height || 0;
        if (curH > 0) {
          newW = clampDimension(Math.round(h * (newW / curH)));
        }
      }
    }

    setImageOptions({
      resize_mode: {
        Exact: {
          width: newW,
          height: h,
        },
      },
    });
  };


  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between h-7 min-h-[28px]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Maximize2 className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span>{t.resizeMode}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <button
          onClick={() => setImageOptions({ resize_mode: { None: null } })}
          className={`p-2.5 rounded-xl border text-center transition-all ${
            resizeType === 'None'
              ? 'border-mint-500 bg-mint-500/10 font-bold text-mint-600 dark:text-mint-400'
              : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40'
          }`}
        >
          {t.resizeNone}
        </button>
        <button
          onClick={() =>
            setImageOptions({
              resize_mode: { Percentage: { percent: 50 } },
            })
          }
          className={`p-2.5 rounded-xl border text-center transition-all ${
            resizeType === 'Percentage'
              ? 'border-mint-500 bg-mint-500/10 font-bold text-mint-600 dark:text-mint-400'
              : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40'
          }`}
        >
          {t.resizePercentage}
        </button>
        <button
          onClick={() => {
            let initW = 1920;
            let initH = 1080;
            if (baseW > 0 && baseH > 0) {
              if (baseW >= baseH) {
                initW = Math.min(1920, baseW);
                initH = clampDimension(Math.round(initW * (baseH / baseW)));
              } else {
                initH = Math.min(1920, baseH);
                initW = clampDimension(Math.round(initH * (baseW / baseH)));
              }
            }
            setImageOptions({
              resize_mode: { MaxBounds: { max_width: initW, max_height: initH } },
            });
          }}
          className={`p-2.5 rounded-xl border text-center transition-all ${
            resizeType === 'MaxBounds'
              ? 'border-mint-500 bg-mint-500/10 font-bold text-mint-600 dark:text-mint-400'
              : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40'
          }`}
        >
          {t.resizeMaxBounds}
        </button>
        <button
          onClick={() => {
            const targetW = clampDimension(liveW || activeFile?.width || 1200);
            const targetH = clampDimension(liveH || activeFile?.height || 800);
            setImageOptions({
              resize_mode: {
                Exact: {
                  width: targetW,
                  height: targetH,
                },
              },
            });
          }}
          className={`p-2.5 rounded-xl border text-center transition-all ${
            resizeType === 'Exact'
              ? 'border-mint-500 bg-mint-500/10 font-bold text-mint-600 dark:text-mint-400'
              : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40'
          }`}
        >
          {t.resizeExact}
        </button>
      </div>

      {/* Dimensions en cours dans l'aperçu */}
      {liveW > 0 && liveH > 0 && (
        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="min-w-0">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider block">
              {t.previewDimensions}
            </span>
            <div className="flex items-center gap-1.5 font-mono mt-0.5">
              {hasDimensionChange && baseW > 0 ? (
                <>
                  <span className="text-slate-500 dark:text-slate-400 text-xs shrink-0">
                    {baseW} × {baseH} px
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span className="font-bold text-mint-600 dark:text-mint-400 text-xs shrink-0">
                    {liveW} × {liveH} px
                  </span>
                </>
              ) : (
                <span className="font-semibold text-slate-700 dark:text-slate-300 text-xs shrink-0">
                  {liveW} × {liveH} px
                </span>
              )}
            </div>
          </div>
          {hasDimensionChange && baseW > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-mint-500/15 text-mint-600 dark:text-mint-400 font-mono font-bold text-[11px] shrink-0 ml-2">
              {Math.round((liveW / baseW) * 100)}%
            </span>
          )}
        </div>
      )}

      {resizeType === 'Percentage' && (
        <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-500">{t.targetPercentage}</span>
            <span className="font-mono font-bold text-mint-500">
              {imageOptions.resize_mode.Percentage?.percent || 50}%
            </span>
          </div>
          <input
            type="range"
            aria-label={t.targetPercentage}
            min="10"
            max="100"
            step="5"
            value={imageOptions.resize_mode.Percentage?.percent || 50}
            onChange={(e) =>
              setImageOptions({
                resize_mode: { Percentage: { percent: Number(e.target.value) } },
              })
            }
            className="w-full accent-mint-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            {[10, 25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() =>
                  setImageOptions({
                    resize_mode: { Percentage: { percent: pct } },
                  })
                }
                className={`hover:text-mint-500 transition-colors cursor-pointer ${
                  (imageOptions.resize_mode.Percentage?.percent || 50) === pct
                    ? 'text-mint-500 font-bold'
                    : ''
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      )}

      {resizeType === 'MaxBounds' && (
        <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-xs text-slate-500 block">{t.maxDimensions}</span>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {t.maxWidth}{' '}
                <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">
                  ({t.pixelLimitHint})
                </span>
              </label>
              <input
                type="number"
                aria-label={t.maxWidth}
                min={MIN_DIMENSION}
                max={MAX_DIMENSION}
                value={
                  imageOptions.resize_mode.MaxBounds?.max_width === 0
                    ? ''
                    : (imageOptions.resize_mode.MaxBounds?.max_width ?? 1920)
                }
                onChange={(e) => handleMaxBoundWidthChange(e.target.value)}
                onBlur={() => {
                  const cur = imageOptions.resize_mode.MaxBounds?.max_width;
                  if (!cur || cur < MIN_DIMENSION) {
                    handleMaxBoundWidthChange(String(baseW > 0 ? Math.min(1920, baseW) : 1920));
                  }
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {t.maxHeight}{' '}
                <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">
                  ({t.pixelLimitHint})
                </span>
              </label>
              <input
                type="number"
                aria-label={t.maxHeight}
                min={MIN_DIMENSION}
                max={MAX_DIMENSION}
                value={
                  imageOptions.resize_mode.MaxBounds?.max_height === 0
                    ? ''
                    : (imageOptions.resize_mode.MaxBounds?.max_height ?? 1080)
                }
                onChange={(e) => handleMaxBoundHeightChange(e.target.value)}
                onBlur={() => {
                  const cur = imageOptions.resize_mode.MaxBounds?.max_height;
                  if (!cur || cur < MIN_DIMENSION) {
                    handleMaxBoundHeightChange(String(baseH > 0 ? Math.min(1080, baseH) : 1080));
                  }
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {resizeType === 'Exact' && (
        <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-xs text-slate-500 block">{t.exactDimensions}</span>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {t.width}{' '}
                <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">
                  ({t.pixelLimitHint})
                </span>
              </label>
              <input
                type="number"
                aria-label={t.width}
                min={MIN_DIMENSION}
                max={MAX_DIMENSION}
                value={
                  imageOptions.resize_mode.Exact?.width === 0
                    ? ''
                    : (imageOptions.resize_mode.Exact?.width ?? (baseW || 1200))
                }
                onChange={(e) => handleExactWidthChange(e.target.value)}
                onBlur={() => {
                  const cur = imageOptions.resize_mode.Exact?.width;
                  if (!cur || cur < MIN_DIMENSION) {
                    handleExactWidthChange(String(baseW > 0 ? baseW : 1200));
                  }
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {t.height}{' '}
                <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">
                  ({t.pixelLimitHint})
                </span>
              </label>
              <input
                type="number"
                aria-label={t.height}
                min={MIN_DIMENSION}
                max={MAX_DIMENSION}
                value={
                  imageOptions.resize_mode.Exact?.height === 0
                    ? ''
                    : (imageOptions.resize_mode.Exact?.height ?? (baseH || 800))
                }
                onChange={(e) => handleExactHeightChange(e.target.value)}
                onBlur={() => {
                  const cur = imageOptions.resize_mode.Exact?.height;
                  if (!cur || cur < MIN_DIMENSION) {
                    handleExactHeightChange(String(baseH > 0 ? baseH : 800));
                  }
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2 pt-2">
        <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={imageOptions.maintain_aspect_ratio}
            onChange={(e) => {
              const maintain = e.target.checked;
              if (maintain && baseW > 0 && baseH > 0) {
                if (resizeType === 'MaxBounds' && imageOptions.resize_mode.MaxBounds) {
                  const curW = imageOptions.resize_mode.MaxBounds.max_width || baseW;
                  const syncedH = clampDimension(Math.round(curW * (baseH / baseW)));
                  setImageOptions({
                    maintain_aspect_ratio: maintain,
                    resize_mode: {
                      MaxBounds: {
                        max_width: curW,
                        max_height: syncedH,
                      },
                    },
                  });
                  return;
                } else if (resizeType === 'Exact' && imageOptions.resize_mode.Exact) {
                  const curW = imageOptions.resize_mode.Exact.width || baseW;
                  const syncedH = clampDimension(Math.round(curW * (baseH / baseW)));
                  setImageOptions({
                    maintain_aspect_ratio: maintain,
                    resize_mode: {
                      Exact: {
                        width: curW,
                        height: syncedH,
                      },
                    },
                  });
                  return;
                }
              }
              setImageOptions({ maintain_aspect_ratio: maintain });
            }}
            className="rounded text-mint-500 accent-mint-500"
          />
          <span>{t.maintainAspect}</span>
        </label>
        <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={imageOptions.do_not_upscale}
            onChange={(e) => setImageOptions({ do_not_upscale: e.target.checked })}
            className="rounded text-mint-500 accent-mint-500"
          />
          <span>{t.doNotUpscale}</span>
        </label>
      </div>
    </div>
  );
};
