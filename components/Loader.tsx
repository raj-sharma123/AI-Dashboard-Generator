import React from 'react';

interface LoaderProps {
  message: string;
}

export const Loader: React.FC<LoaderProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-surface rounded-2xl shadow-subtle h-full min-h-[calc(100vh-200px)] border border-border-color">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-primary"></div>
      <p className="mt-6 text-xl font-semibold text-text-primary">{message}</p>
      <p className="mt-2 text-text-secondary">AI is working its magic, this may take a moment...</p>
    </div>
  );
};