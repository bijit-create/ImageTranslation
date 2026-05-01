import React, { useState, useRef, useEffect } from 'react';
import { translateImageText, TranslationBox } from '../services/gemini';
import { drawTranslatedImage } from '../utils/canvas';
import { Download, Loader2, ArrowRight, Maximize2, Minimize2, Trash2, GripHorizontal } from 'lucide-react';
import { motion } from 'motion/react';

import { Language } from '../constants';

interface TranslationWorkspaceProps {
  file: File;
  base64Image: string;
  onReset: () => void;
  targetLanguage: Language;
}

export function TranslationWorkspace({ file, base64Image, onReset, targetLanguage }: TranslationWorkspaceProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [translations, setTranslations] = useState<TranslationBox[] | null>(null);
  const [useCleanBackground, setUseCleanBackground] = useState(false);
  const [showHandles, setShowHandles] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      if (translations && canvasRef.current) {
        drawTranslatedImage(canvasRef.current, img, translations, targetLanguage, useCleanBackground);
      }
    };
    img.src = base64Image;
  }, [base64Image]);

  const handleTranslate = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      // Extract base64 data without prefix
      const base64Data = base64Image.split(',')[1];
      const response = await translateImageText(base64Data, file.type, targetLanguage.label);
      
      // Automatically toggle clean background if it's a plain text image
      setUseCleanBackground(response.isPlainTextImage);

      // Add id, default multiplier, and sample exact colors from the image
      const editableResult = await new Promise<TranslationBox[]>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(img, 0, 0);
          }

          const mapped = response.translations.map((item, index) => {
            let bgHex = item.backgroundColor || '#ffffff';
            let textHex = item.textColor || '#000000';

            if (ctx) {
              try {
                const [ymin, xmin, ymax, xmax] = item.box2d;
                const x = (xmin / 1000) * img.width;
                const y = (ymin / 1000) * img.height;
                
                // Sample multiple pixels around the box to find the most likely background color
                const samples = [
                  { dx: -5, dy: -5 },
                  { dx: 5, dy: -5 },
                  { dx: -5, dy: 5 },
                  { dx: 2, dy: -2 },
                ];
                
                const colorCounts: Record<string, number> = {};
                
                samples.forEach(s => {
                  const sx = Math.max(0, Math.min(img.width - 1, Math.floor(x) + s.dx));
                  const sy = Math.max(0, Math.min(img.height - 1, Math.floor(y) + s.dy));
                  const p = ctx.getImageData(sx, sy, 1, 1).data;
                  const hex = '#' + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, '0')).join('');
                  colorCounts[hex] = (colorCounts[hex] || 0) + 1;
                });
                
                bgHex = Object.entries(colorCounts).sort((a, b) => b[1] - a[1])[0][0];
              } catch (e) {
                console.error("Failed to sample color", e);
              }
            }

            // Ensure valid hex for color pickers
            const tempCtx = document.createElement('canvas').getContext('2d');
            if (tempCtx) {
              tempCtx.fillStyle = bgHex;
              bgHex = tempCtx.fillStyle;
              tempCtx.fillStyle = item.textColor || '#000000';
              textHex = tempCtx.fillStyle;
            }

            return {
              ...item,
              id: `box-${index}`,
              fontSizeMultiplier: 1,
              maskPadding: 1,
              backgroundColor: bgHex,
              textColor: textHex,
              isTransparent: false,
            };
          });
          resolve(mapped);
        };
        img.src = base64Image;
      });

      setTranslations(editableResult);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to translate image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const updateTranslation = (id: string, field: keyof TranslationBox, value: any) => {
    if (!translations) return;
    setTranslations(translations.map(t => 
      t.id === id ? { ...t, [field]: value } : t
    ));
  };

  const syncBoxPosition = (id: string, deltaX: number, deltaY: number, containerWidth: number, containerHeight: number) => {
    if (!translations) return;
    setTranslations(translations.map(t => {
      if (t.id !== id) return t;
      const [ymin, xmin, ymax, xmax] = t.box2d;
      const dx = (deltaX / containerWidth) * 1000;
      const dy = (deltaY / containerHeight) * 1000;
      return {
        ...t,
        box2d: [
          Math.max(0, Math.min(1000, ymin + dy)),
          Math.max(0, Math.min(1000, xmin + dx)),
          Math.max(0, Math.min(1000, ymax + dy)),
          Math.max(0, Math.min(1000, xmax + dx))
        ] as [number, number, number, number]
      };
    }));
  };

  const deleteTranslation = (id: string) => {
    if (!translations) return;
    setTranslations(translations.filter(t => t.id !== id));
  };

  useEffect(() => {
    if (translations && canvasRef.current && loadedImageRef.current) {
      drawTranslatedImage(canvasRef.current, loadedImageRef.current, translations, targetLanguage, useCleanBackground);
    }
  }, [translations, targetLanguage, useCleanBackground]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL(file.type);
    const a = document.createElement('a');
    a.href = dataUrl;
    const ext = file.name.split('.').pop() || 'png';
    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    a.download = `${nameWithoutExt}_${targetLanguage.name}.${ext}`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">Translation Workspace</h2>
        <div className="space-x-4">
          <button
            onClick={onReset}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Upload Another
          </button>
          {!translations && (
            <button
              onClick={handleTranslate}
              disabled={isProcessing}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                `Translate to ${targetLanguage.label}`
              )}
            </button>
          )}
          {translations && (
            <button
              onClick={handleDownload}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 flex items-center cursor-pointer font-devanagari transition-colors shadow-md"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Result
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 text-sm text-red-700 bg-red-50 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider">Original</h3>
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
            <img src={base64Image} alt="Original" className="w-full h-auto object-contain" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider">{targetLanguage.label} Preview</h3>
            <label className="flex items-center gap-2 cursor-pointer group">
              <input 
                type="checkbox" 
                checked={showHandles} 
                onChange={(e) => setShowHandles(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-xs font-medium text-slate-500 group-hover:text-slate-700 transition-colors">Show Layout Handles</span>
            </label>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm min-h-[200px] flex items-center justify-center relative">
            {isProcessing && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                <p className="text-sm font-medium text-slate-600">Detecting text & translating...</p>
                <p className="text-xs text-slate-400 mt-2">This may take a few moments</p>
              </div>
            )}
            {!translations && !isProcessing && (
              <div className="text-center p-8 text-slate-400">
                <ArrowRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Click translate to see the result</p>
              </div>
            )}
            
            <div className="relative inline-block w-full">
              <canvas
                ref={canvasRef}
                className={`w-full h-auto object-contain block ${!translations ? 'hidden' : ''}`}
              />
              
              {/* Draggable Interaction Layer */}
              {translations && canvasRef.current && showHandles && (
                <div className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
                  {translations.map((t) => {
                    const [ymin, xmin, ymax, xmax] = t.box2d;
                    const top = `${ymin / 10}%`;
                    const left = `${xmin / 10}%`;
                    const width = `${(xmax - xmin) / 10}%`;
                    const height = `${(ymax - ymin) / 10}%`;
                    
                    return (
                      <motion.div
                        key={t.id}
                        drag
                        dragMomentum={false}
                        onDragEnd={(_, info) => {
                          const container = canvasRef.current;
                          if (container) {
                            syncBoxPosition(t.id!, info.offset.x, info.offset.y, container.clientWidth, container.clientHeight);
                          }
                        }}
                        style={{ 
                          top, 
                          left, 
                          width, 
                          height,
                          position: 'absolute'
                        }}
                        className="border border-dashed border-indigo-400/40 hover:border-solid hover:border-indigo-600 hover:bg-indigo-500/5 cursor-move pointer-events-auto group/box-handle transition-all"
                        title="Drag to reposition"
                      >
                        <div className="opacity-0 group-hover/box-handle:opacity-100 bg-indigo-600 text-white p-0.5 rounded-sm absolute -top-2 -left-2 shadow-sm transition-opacity z-30">
                          <GripHorizontal className="w-3 h-3" />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {translations && (
        <div className="mt-12 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Edit & Refine</h3>
              <p className="text-sm text-slate-500">Adjust text, size, and layout. Toggle "Clean Render" for plain documents.</p>
            </div>
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setUseCleanBackground(false)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${!useCleanBackground ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Original Background
              </button>
              <button
                onClick={() => setUseCleanBackground(true)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${useCleanBackground ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Clean Render (NCERT)
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {translations.map((t) => (
              <div key={t.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wider truncate" title={t.originalText}>
                  {t.originalText}
                </div>
                <textarea
                  value={t.translatedText}
                  onChange={(e) => updateTranslation(t.id!, 'translatedText', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none font-devanagari"
                  rows={2}
                  dir="auto"
                />
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5" title="Background Color">
                    <div className="w-5 h-5 rounded-md border border-slate-300 overflow-hidden relative">
                      <input
                        type="color"
                        value={t.backgroundColor}
                        onChange={(e) => updateTranslation(t.id!, 'backgroundColor', e.target.value)}
                        disabled={t.isTransparent}
                        className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer disabled:opacity-50"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5" title="Text Color">
                    <div className="w-5 h-5 rounded-md border border-slate-300 overflow-hidden relative">
                      <input
                        type="color"
                        value={t.textColor}
                        onChange={(e) => updateTranslation(t.id!, 'textColor', e.target.value)}
                        className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer" title="Hide original text behind box">
                    <input
                      type="checkbox"
                      checked={!(t.isTransparent || false)}
                      onChange={(e) => updateTranslation(t.id!, 'isTransparent', !e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs text-slate-500">Hide Original</span>
                  </label>
                  <div className="flex items-center gap-1.5 ml-auto" title="Alignment">
                    <select
                      value={t.alignment || 'left'}
                      onChange={(e) => updateTranslation(t.id!, 'alignment', e.target.value)}
                      className="text-xs border border-slate-300 rounded px-1 py-0.5 bg-white cursor-pointer"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  <button
                    onClick={() => deleteTranslation(t.id!)}
                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="h-4 w-px bg-slate-200 mx-1"></div>
                  <div className="flex flex-col gap-1 flex-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] text-slate-400 font-medium uppercase">Font Size</span>
                      <span className="text-[10px] font-mono text-slate-500">{((t.fontSizeMultiplier || 1) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Minimize2 className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.05"
                        value={t.fontSizeMultiplier || 1}
                        onChange={(e) => updateTranslation(t.id!, 'fontSizeMultiplier', parseFloat(e.target.value))}
                        className="flex-1 accent-indigo-600 h-1.5"
                      />
                      <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </div>
                  <div className="h-4 w-px bg-slate-200 mx-1"></div>
                  <div className="flex flex-col gap-1 flex-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] text-slate-400 font-medium uppercase">Mask Padding</span>
                      <span className="text-[10px] font-mono text-slate-500">{t.maskPadding || 1}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="0.1"
                      value={t.maskPadding || 1}
                      onChange={(e) => updateTranslation(t.id!, 'maskPadding', parseFloat(e.target.value))}
                      className="w-full accent-emerald-600 h-1.5"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
