import React, { useState } from 'react';
import {
  Bus,
  Radio,
  MapPin,
  Calendar,
  MessageSquare,
  Ticket,
  Globe,
  ChevronDown,
  Navigation,
} from 'lucide-react';
import { Language, LANGUAGES, TRANSLATIONS } from '../data/translations.ts';

interface NavbarProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  activeTab: 'map' | 'schedule' | 'tickets';
  setActiveTab: (tab: 'map' | 'schedule' | 'tickets') => void;
  isSharing: boolean;
  onOpenShareModal: () => void;
  activeRidersCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  setLanguage,
  activeTab,
  setActiveTab,
  isSharing,
  onOpenShareModal,
  activeRidersCount: _activeRidersCount,
}) => {
  const [isLangOpen, setIsLangOpen] = useState<boolean>(false);
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-30 bg-slate-900 border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand - strictly app name without extra titles */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Bus className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-white">
              {t.appName}
            </span>
          </div>

          {/* Navigation Tabs (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveTab('map')}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                activeTab === 'map'
                  ? 'bg-slate-800 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {t.liveMap}
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                activeTab === 'schedule'
                  ? 'bg-slate-800 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {t.timetables}
            </button>
            <button
              onClick={() => setActiveTab('tickets')}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                activeTab === 'tickets'
                  ? 'bg-emerald-700 text-white shadow-sm font-semibold'
                  : 'text-emerald-400 hover:text-emerald-300'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              {t.bookTicket}
            </button>
          </nav>

          {/* Right Controls: Language Selector & Share Ride Button */}
          <div className="flex items-center gap-2.5">
            {/* Language Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
                title="Select language / மொழி தேர்ந்தெடுக்கவும்"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-semibold">{currentLangObj.nativeName}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isLangOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsLangOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-50 text-xs">
                    <div className="px-3 py-1 text-[10px] text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                      Select Language
                    </div>
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code);
                          setIsLangOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between transition-colors ${
                          language === lang.code
                            ? 'bg-emerald-950/80 text-emerald-400 font-bold'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <span className="font-medium">{lang.nativeName}</span>
                        <span className="text-[10px] text-slate-500">{lang.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Share My Ride Location Button */}
            <button
              onClick={onOpenShareModal}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                isSharing
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 ring-2 ring-amber-400/40 animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isSharing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {isSharing ? t.sharingActive : t.shareMyRide}
              </span>
              <span className="sm:hidden">
                {isSharing ? 'Sharing' : 'Share GPS'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip (3 tabs: Map, Timetables, Book Ticket) */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-1.5 text-xs py-1 px-3 rounded ${
              activeTab === 'map' ? 'text-emerald-400 font-bold bg-slate-800/60' : 'text-slate-400'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {t.liveMap}
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-1.5 text-xs py-1 px-3 rounded ${
              activeTab === 'schedule' ? 'text-emerald-400 font-bold bg-slate-800/60' : 'text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {t.timetables}
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-1.5 text-xs py-1 px-3 rounded ${
              activeTab === 'tickets' ? 'text-emerald-400 font-bold bg-slate-800/60' : 'text-emerald-400/80'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            {t.bookTicket}
          </button>
        </div>
      </div>
    </header>
  );
};
