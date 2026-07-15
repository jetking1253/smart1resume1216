import React from 'react';
import { Download } from 'lucide-react';

interface PDFDownloadButtonProps {
  label: string;
}

const PDFDownloadButton: React.FC<PDFDownloadButtonProps> = ({ label }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="flex items-center gap-2 px-3 md:px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-md shadow-blue-600/20 transition"
      title="使用浏览器打印预览保存为 PDF"
    >
      <Download size={16} />
      <span className="hidden md:inline">{label}</span>
    </button>
  );
};

export default PDFDownloadButton;
