import React, { useState } from 'react';
import { Terminal } from 'lucide-react';
import { SANDBOX_TEMPLATES } from '../data/curriculum';
import { PythonEditor } from '../components/PythonEditor';

export const SandboxView: React.FC = () => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(SANDBOX_TEMPLATES[0].id);

  const activeTemplate =
    SANDBOX_TEMPLATES.find((t) => t.id === selectedTemplateId) || SANDBOX_TEMPLATES[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
            Isolated WebAssembly CPython 3 Sandbox
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white flex items-center gap-3">
            <Terminal className="w-7 h-7 text-[#D4A84B]" />
            Interactive Python Playground
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Experiment freely with Python standard library modules (math, statistics, random,
            datetime, re, json, csv) inside a browser-isolated sandbox with strict timeout protection.
          </p>
        </div>
      </div>

      {/* Preset Starter Templates */}
      <div className="flex flex-wrap items-center gap-2">
        {SANDBOX_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => setSelectedTemplateId(tpl.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              selectedTemplateId === tpl.id
                ? 'border-[#D4A84B] bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] text-slate-600 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            {tpl.label}
          </button>
        ))}
      </div>

      <PythonEditor
        initialCode={activeTemplate.code}
        title={`Playground · ${activeTemplate.label}`}
        heightClass="h-96"
      />
    </div>
  );
};
