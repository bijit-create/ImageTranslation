import React, { useState } from 'react';
import { ImageUploader } from './ImageUploader';
import { analyzeImage } from '../services/gemini';
import { Loader2, Sparkles } from 'lucide-react';

export function ImageAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = (uploadedFile: File, base64: string) => {
    setFile(uploadedFile);
    setBase64Image(base64);
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!base64Image || !file || !prompt) return;
    setIsProcessing(true);
    setError(null);
    try {
      const base64Data = base64Image.split(',')[1];
      const analysis = await analyzeImage(base64Data, file.type, prompt);
      setResult(analysis);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to analyze image.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!file || !base64Image) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Analyze Images with Gemini</h2>
          <p className="text-slate-600">Upload an image and ask Gemini to analyze it.</p>
        </div>
        <ImageUploader onImageUpload={handleImageUpload} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">Image Analyzer</h2>
        <button
          onClick={() => { setFile(null); setBase64Image(null); setResult(null); }}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          Upload Another
        </button>
      </div>

      <div className="flex gap-4">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., What is in this image? Describe the objects."
          className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
        />
        <button
          onClick={handleAnalyze}
          disabled={isProcessing || !prompt}
          className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center cursor-pointer"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
          Analyze
        </button>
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

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider">Analysis</h3>
          <div className="border border-slate-200 rounded-xl bg-white shadow-sm min-h-[200px] p-6 relative">
            {isProcessing && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 rounded-xl">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                <p className="text-sm font-medium text-slate-600">Analyzing image...</p>
              </div>
            )}
            {result ? (
              <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">
                {result}
              </div>
            ) : !isProcessing ? (
              <div className="text-center p-8 text-slate-400 h-full flex flex-col items-center justify-center">
                <p className="text-sm">Analysis result will appear here</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
