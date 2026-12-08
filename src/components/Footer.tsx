import React from 'react';
import { Globe2, ShieldCheck } from 'lucide-react';
import { LanguageCode } from '../types';
import { FUTURE_GLOBAL_LANGUAGES, translate } from '../i18n/translations';

interface FooterProps {
  language: LanguageCode;
}

export const Footer: React.FC<FooterProps> = ({ language }) => {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        {/* Brand + Logo */}
        <div className="flex items-start gap-3">
          <img
            src="/assets/veyorak-logo.jpg"
            alt="VEYORAK AI Logo"
            className="w-12 h-12 rounded-xl object-cover border border-slate-700"
          />
          <div>
            <h3 className="font-display font-bold text-white text-base">VEYORAK AI</h3>
            <p className="text-xs text-sky-400 font-medium">{translate(language, 'tagline')}</p>
            <p className="text-xs text-slate-400 mt-1">
              Connected Business, Mall, RouteX Indoor Navigation & AI Marketing Ecosystem.
            </p>
          </div>
        </div>

        {/* Founder / Creator Credit with Krishna's Photo */}
        <div className="flex items-center gap-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 shadow-lg">
          <img
            src="/assets/krishna-founder.jpg"
            alt="Krishna — Founder & Creator of VEYORAK AI"
            className="w-14 h-14 rounded-full object-cover object-top border-2 border-sky-400 shadow-md shrink-0"
          />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">
              Founder & Creator
            </div>
            <div className="text-sm font-bold text-white">Krishna</div>
            <p className="text-xs text-slate-400">{translate(language, 'footerCredit')}</p>
          </div>
        </div>

        {/* Global & Security Compliance */}
        <div className="space-y-2 text-xs text-slate-400">
          <div className="flex items-center gap-2 text-slate-200 font-medium">
            <Globe2 className="w-4 h-4 text-sky-400" />
            <span>9 Regional Languages Active • Global Expansion Ready</span>
          </div>
          <p className="text-[11px]">Roadmap: {FUTURE_GLOBAL_LANGUAGES.join(', ')}</p>
          <div className="flex items-center gap-2 text-emerald-400/90 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero-Budget Prototype • PhonePe Checkout in DEMO MODE • RouteX Future Integration</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
