import React from 'react';
import { ChartBarIcon } from './icons';

export const Header: React.FC = () => {
  return (
    <header className="bg-surface p-4 sticky top-0 z-10 border-b border-border-color h-[68px]">
      <div className="container mx-auto flex items-center h-full">
        <ChartBarIcon className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold ml-3 text-text-primary tracking-tight">
          AI Dashboard Generator
        </h1>
      </div>
    </header>
  );
};