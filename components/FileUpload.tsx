import React, { useState, useCallback } from 'react';
import { UploadIcon } from './icons';

interface FileUploadProps {
  onFileUpload: (file: File) => void;
  disabled: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileUpload, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };
  
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);
  
  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileUpload(file);
    }
    e.dataTransfer.clearData();
  }, [onFileUpload]);


  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold text-text-primary mb-4">Upload Data</h2>
      <label
        htmlFor="file-upload"
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center w-full p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
        ${disabled ? 'bg-gray-200 cursor-not-allowed' : 
        isDragging ? 'border-primary bg-blue-50' : 'border-border-color bg-gray-50 hover:bg-gray-100 hover:border-gray-400'}`}
      >
        <div className="flex flex-col items-center justify-center text-center">
          <UploadIcon className={`w-12 h-12 mb-4 ${isDragging ? 'text-primary' : 'text-gray-400'}`} />
          <p className="mb-2 text-md text-text-secondary">
            <span className="font-semibold text-primary">Click to upload</span> or drag and drop
          </p>
          <p className="text-sm text-text-secondary">CSV or XLSX file</p>
        </div>
        <input 
          id="file-upload" 
          type="file" 
          className="hidden" 
          onChange={handleFileChange} 
          accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          disabled={disabled}
        />
      </label>
    </div>
  );
};