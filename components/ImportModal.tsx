import React, { useState } from 'react';
import { X, Upload, FileText, Sparkles, Loader2 } from 'lucide-react';
import { ResumeData } from '../types';
import { MOCK_IMPORTED_DATA } from '../constants';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: ResumeData) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleAnalyze = () => {
    setIsLoading(true);
    
    // TODO: Connect to OpenAI/Gemini API or OCR Service here
    // Example: const result = await api.parseResume(textOrImage);
    
    setTimeout(() => {
      setIsLoading(false);
      onImport(MOCK_IMPORTED_DATA);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800">
            <Sparkles className="text-blue-600" size={20} />
            Smart Import
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button 
            className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'text' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('text')}
          >
            Paste Text
          </button>
          <button 
            className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'image' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('image')}
          >
            Upload Image
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'text' ? (
            <textarea 
              className="w-full h-48 p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none text-sm text-gray-700 bg-gray-50"
              placeholder="Paste your resume content here (e.g. from LinkedIn)..."
            ></textarea>
          ) : (
            <div className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center bg-gray-50 hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer group">
              <Upload className="text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" size={32} />
              <p className="text-sm text-gray-500 font-medium group-hover:text-blue-600">Drag & Drop or Click to Upload</p>
              <p className="text-xs text-gray-400 mt-1">Supports PNG, JPG (Max 5MB)</p>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
            >
              Cancel
            </button>
            <button 
              onClick={handleAnalyze}
              disabled={isLoading}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-lg shadow-blue-600/20 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed transition"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {activeTab === 'text' ? 'Analyze & Auto-Fill' : 'Scan & Auto-Fill'}
                </>
              )}
            </button>
          </div>
          
          <p className="text-center text-xs text-gray-400 mt-4">
            * This mock simulation uses demo data. In a real app, this would use OCR & LLMs.
          </p>
        </div>
      </div>
    </div>
  );
};
