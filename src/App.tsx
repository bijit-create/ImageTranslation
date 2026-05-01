/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { TranslationWorkspace } from './components/TranslationWorkspace';
import { ImageEditor } from './components/ImageEditor';
import { ImageGenerator } from './components/ImageGenerator';
import { ImageAnalyzer } from './components/ImageAnalyzer';
import { AccessTokenGuard } from './components/AccessTokenGuard';
import { Languages, Wand2, Image as ImageIcon, Sparkles, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from './constants';

type Tab = 'translate' | 'edit' | 'generate' | 'analyze';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('translate');
  const [file, setFile] = useState<File | null>(null);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState(SUPPORTED_LANGUAGES[0]);

  const handleImageUpload = (uploadedFile: File, base64: string) => {
    setFile(uploadedFile);
    setBase64Image(base64);
  };

  const handleReset = () => {
    setFile(null);
    setBase64Image(null);
  };

  return (
    <AccessTokenGuard>
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-indigo-100 p-2 rounded-lg">
                  <Languages className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-4">
                  <h1 className="text-xl font-bold text-slate-900">Anuvaad Studio</h1>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">AI Image Tools</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="hidden sm:flex items-center bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                  <Globe className="w-4 h-4 text-slate-500 mr-2" />
                  <span className="text-xs font-medium text-slate-500 mr-2 uppercase tracking-tight">Target:</span>
                  <select 
                    value={targetLanguage.name}
                    onChange={(e) => {
                      const lang = SUPPORTED_LANGUAGES.find(l => l.name === e.target.value);
                      if (lang) setTargetLanguage(lang);
                    }}
                    className="text-sm font-semibold text-slate-900 bg-transparent border-none focus:ring-0 cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.map(lang => (
                      <option key={lang.name} value={lang.name}>
                        {lang.label} — {lang.native}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
                  <button
                    onClick={() => setActiveTab('translate')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md flex items-center cursor-pointer ${activeTab === 'translate' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <Languages className="w-4 h-4 mr-2" /> Translate
                  </button>
                  <button
                    onClick={() => setActiveTab('edit')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md flex items-center cursor-pointer ${activeTab === 'edit' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <Wand2 className="w-4 h-4 mr-2" /> Edit
                  </button>
                  <button
                    onClick={() => setActiveTab('generate')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md flex items-center cursor-pointer ${activeTab === 'generate' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <ImageIcon className="w-4 h-4 mr-2" /> Generate
                  </button>
                  <button
                    onClick={() => setActiveTab('analyze')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md flex items-center cursor-pointer ${activeTab === 'analyze' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <Sparkles className="w-4 h-4 mr-2" /> Analyze
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {activeTab === 'translate' && (
            <>
              {!file || !base64Image ? (
                <div className="max-w-2xl mx-auto">
                  <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-slate-900 mb-4">Translate images to {targetLanguage.label} instantly</h2>
                    <p className="text-slate-600">Upload any image containing English text. We'll detect the text, translate it to {targetLanguage.label}, and seamlessly render it back onto the image.</p>
                  </div>
                  <ImageUploader onImageUpload={handleImageUpload} />
                </div>
              ) : (
                <TranslationWorkspace 
                  file={file} 
                  base64Image={base64Image} 
                  onReset={handleReset} 
                  targetLanguage={targetLanguage}
                />
              )}
            </>
          )}
          
          {activeTab === 'edit' && <ImageEditor />}
          
          {activeTab === 'generate' && <ImageGenerator targetLanguage={targetLanguage} />}

          {activeTab === 'analyze' && <ImageAnalyzer />}
        </main>
      </div>
    </AccessTokenGuard>
  );
}
