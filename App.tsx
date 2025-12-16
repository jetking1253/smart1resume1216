import React, { useState, useRef } from 'react';
import ReactToPrint from 'react-to-print';
import { Download, Save, RotateCcw, FileText, Globe, Sparkles } from 'lucide-react';
import { Editor } from './components/Editor';
import { Preview } from './components/Preview';
import { ImportModal } from './components/ImportModal';
import { ResumeData, Language } from './types';
import { INITIAL_DATA, TRANSLATIONS, MOCK_CN_DATA } from './constants';

const App: React.FC = () => {
  // State
  const [resumeData, setResumeData] = useState<ResumeData>(() => {
    const saved = localStorage.getItem('smartResumeData');
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  });
  const [language, setLanguage] = useState<Language>('en');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const componentRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];

  // Handlers
  const handleSave = () => {
    try {
      localStorage.setItem('smartResumeData', JSON.stringify(resumeData));
      alert(language === 'en' ? 'Resume saved!' : '简历已保存！');
    } catch (e) {
      alert('Failed to save.');
    }
  };

  const handleReset = () => {
    const msg = language === 'en' ? 'Reset all data?' : '重置所有数据？';
    if (confirm(msg)) {
      setResumeData(INITIAL_DATA);
      localStorage.removeItem('smartResumeData');
    }
  };

  const handleLanguageToggle = () => {
    const newLang = language === 'en' ? 'zh' : 'en';
    setLanguage(newLang);
    
    // Simulate content translation for demo purposes
    // TODO: Connect to OpenAI API for real-time translation
    if (newLang === 'zh') {
      setResumeData(MOCK_CN_DATA);
    } else {
      setResumeData(INITIAL_DATA);
    }
  };

  const handleImportData = (newData: ResumeData) => {
    setResumeData(newData);
    alert(language === 'en' ? 'Resume parsed successfully!' : '简历解析成功！');
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-slate-100">
      {/* Header - Hidden when printing */}
      <header className="no-print h-16 bg-white border-b border-gray-200 shadow-sm z-10 flex items-center justify-between px-4 md:px-6 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white shadow-blue-200">
            <FileText size={20} />
          </div>
          <h1 className="text-lg md:text-xl font-bold text-gray-800 hidden sm:block">{t.title}</h1>
        </div>
        
        <div className="flex items-center gap-2 md:gap-3">
           {/* Smart Import Button */}
           <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-md transition border border-purple-100"
          >
            <Sparkles size={16} />
            <span className="hidden lg:inline">{t.import}</span>
          </button>

          {/* Language Toggle */}
          <button 
            onClick={handleLanguageToggle}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-md transition"
          >
            <Globe size={16} />
            <span className="hidden lg:inline">{t.translate}</span>
          </button>

          <button 
            onClick={handleReset}
            className="p-2 md:px-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition"
            title={t.reset}
          >
            <RotateCcw size={18} />
          </button>
          
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-3 md:px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition"
          >
            <Save size={16} />
            <span className="hidden md:inline">{t.save}</span>
          </button>
          
          <ReactToPrint
            trigger={() => (
              <button 
                className="flex items-center gap-2 px-3 md:px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-md shadow-blue-600/20 transition"
              >
                <Download size={16} />
                <span className="hidden md:inline">{t.download}</span>
              </button>
            )}
            content={() => componentRef.current}
            documentTitle={`Resume - ${resumeData.personal.fullName || 'Draft'}`}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden h-[calc(100vh-64px)] relative">
        {/* Left Panel: Editor - Hidden when printing */}
        <div className="no-print w-full md:w-[400px] lg:w-[480px] flex-shrink-0 border-r border-gray-200 bg-white h-full overflow-hidden transition-all duration-300">
          <Editor data={resumeData} setData={setResumeData} lang={language} />
        </div>

        {/* Right Panel: Preview */}
        <div className="flex-1 bg-slate-100 overflow-y-auto p-4 md:p-8 flex justify-center custom-scrollbar">
           {/* In print mode, we just want the preview component to take over */}
           <div className="scale-[0.5] sm:scale-[0.6] md:scale-[0.75] lg:scale-[0.85] xl:scale-100 origin-top transition-transform duration-200">
             <div ref={componentRef}>
                <Preview data={resumeData} setData={setResumeData} />
             </div>
           </div>
        </div>
      </main>

      {/* Modals */}
      <ImportModal 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        onImport={handleImportData}
      />
    </div>
  );
};

export default App;
