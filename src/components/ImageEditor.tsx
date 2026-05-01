import React, { useState } from 'react';
import { ImageUploader } from './ImageUploader';
import { editImage } from '../services/gemini';
import { Loader2, Wand2, Download } from 'lucide-react';

export function ImageEditor() {
  const [file, setFile] = useState<File | null>(null);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = (uploadedFile: File, base64: string) => {
    setFile(uploadedFile);
    setBase64Image(base64);
    setResultImage(null);
  };

  const handleEdit = async () => {
    if (!base64Image || !file || !prompt) return;
    setIsProcessing(true);
    setError(null);
    try {
      const base64Data = base64Image.split(',')[1];
      const result = await editImage(base64Data, file.type, prompt);
      setResultImage(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to edit image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const a = document.createElement('a');
    a.href = resultImage;
    a.download = `edited_image.png`;
    a.click();
  };

  if (!file || !base64Image) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Edit Images with AI</h2>
          <p className="text-slate-600">Upload an image and describe how you want to edit it.</p>
        </div>
        <ImageUploader onImageUpload={handleImageUpload} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">Image Editor</h2>
        <button
          onClick={() => { setFile(null); setBase64Image(null); setResultImage(null); }}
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
          placeholder="e.g., Add a retro filter, Remove the person in the background"
          className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
        />
        <button
          onClick={handleEdit}
          disabled={isProcessing || !prompt}
          className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center cursor-pointer"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
          Edit Image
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
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider">Result</h3>
            {resultImage && (
              <button onClick={handleDownload} className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center cursor-pointer">
                <Download className="w-4 h-4 mr-1" /> Download
              </button>
            )}
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm min-h-[200px] flex items-center justify-center relative">
            {isProcessing && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                <p className="text-sm font-medium text-slate-600">Editing image...</p>
              </div>
            )}
            {resultImage ? (
              <img src={resultImage} alt="Result" className="w-full h-auto object-contain" />
            ) : !isProcessing ? (
              <div className="text-center p-8 text-slate-400">
                <p className="text-sm">Result will appear here</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
