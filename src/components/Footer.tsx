import React from 'react';
import { ExternalLink, Moon, Sun } from 'lucide-react';
import { BRAND_LOGO_URL, SOURCE_REPOSITORY_URL } from '../data/curriculum';
import { DEVELOPER_PORTFOLIOS_SOURCE_URL } from '../data/pythonCareers';
import { PYTHON_MINI_PROJECTS_SOURCE_URL } from '../data/pythonMiniProjects';
import { ROADMAP_SH_PYTHON_URL } from '../data/pythonResources';
import { PROJECT_LAB_SOURCE_URL } from '../data/projectLab';
import { LEARN_PYTHON_SOURCE_URL } from '../data/pythonMastery';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { setActiveView, theme, toggleTheme } = useApp();

  const nav = (view: Parameters<typeof setActiveView>[0]) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#050C1B] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200 dark:border-slate-800/80">
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_URL}
                alt="30 Days of Python Code Quest logo"
                className="w-10 h-10 rounded-full object-cover ring-1 ring-[#D4A84B]/50"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="font-display font-bold text-base text-[#0A1931] dark:text-white">
                  30 Days of Python — Code Quest
                </p>
                <p className="text-xs text-[#B48425] dark:text-[#E4BA5E] font-medium">
                  Learn. Practice. Build. Master Python.
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              The Python Developer Journey — combining a 30-day mission curriculum, unit-tested Practice Arena, real-world Project Lab, Python Mastery deep dives, and verifiable certificates.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#0A1931] dark:text-white">Platform Areas</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => nav('academy')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  Python Academy Pathways
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('zero')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  Python From Zero & Beginner Roadmap
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('map')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  30-Day Python Max
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('projects')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  Project Lab & Mini Projects
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('resources')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  Resources & Why Learn Python
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('verify')} className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer">
                  Verify Certificate
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0A1931] dark:text-white">
              Open-Source Educational Attribution (MIT License)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Interactive exercises, unit tests, and platform tooling are original Code Quest works built with full attribution to these MIT-licensed educational repositories:
            </p>
            <ul className="space-y-1.5 text-xs">
              <li>
                <a
                  href={SOURCE_REPOSITORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  Asabeneh / 30-Days-Of-Python (Main 30-Day Curriculum)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={PROJECT_LAB_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  practical-tutorials / project-based-learning (Python Project Index)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={LEARN_PYTHON_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  trekhleb / learn-python (Python Mastery Topics · MIT)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={PYTHON_MINI_PROJECTS_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  Python-World / python-mini-projects (Mini Projects · MIT)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={ROADMAP_SH_PYTHON_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  roadmap.sh / python (Beginner Roadmap Reference)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={DEVELOPER_PORTFOLIOS_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                >
                  emmabostian / developer-portfolios (Career Portfolio Inspiration)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} 30 Days of Python — Code Quest · The Python Developer Journey.</p>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#D4A84B]/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#E4BA5E]" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          </button>
        </div>
      </div>
    </footer>
  );
};
