import React from 'react';
import { BRAND_LOGO_URL } from '../data/curriculum';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#060E1F] p-6">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-full border-2 border-[#D4A84B]/30 flex items-center justify-center">
          <img
            src={BRAND_LOGO_URL}
            alt="30 Days of Python Code Quest"
            className="w-20 h-20 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
      <h1 className="font-display text-xl font-bold text-[#0A1931] dark:text-white tracking-tight">
        30 Days of Python — Code Quest
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
        Initializing your learning workspace...
      </p>
    </div>
  );
};
