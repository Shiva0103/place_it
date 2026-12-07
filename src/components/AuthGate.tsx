import React from 'react';
import { AuthFormContent } from './AuthModal';
import { useApp } from '../context/AppContext';
import { ShieldCheck, Lock } from 'lucide-react';

export const AuthGate: React.FC = () => {
  const { platformSettings, isCloudActive, setIsCloudModalOpen } = useApp();

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center selection:bg-emerald-500 selection:text-white">
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl flex flex-col">
        {/* Top Hero Brand Header */}
        <div className="bg-slate-950 text-white p-5 pb-6 rounded-b-3xl shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/30">
                <span className="text-2xl font-black tracking-tighter">P</span>
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight leading-none">
                  {platformSettings.appName || 'PickIt'}
                </h1>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  {platformSettings.tagline}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCloudModalOpen(true)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                isCloudActive
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isCloudActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isCloudActive ? 'Cloud Live' : 'Local Mode'}</span>
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-white flex items-center gap-1">
                <span>Authentication Required for Every Login</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              </h2>
              <p className="text-[10px] text-slate-400 leading-snug">
                Select your role below and sign in with your registered Gmail or Mobile Number and Password.
              </p>
            </div>
          </div>
        </div>

        {/* Shared Strict Authentication Form */}
        <div className="flex-1 p-4 overflow-y-auto">
          <AuthFormContent />
        </div>

        {/* Footer Support */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 text-center text-[10px] text-slate-500">
          Need help? Contact Admin Support: <strong>{platformSettings.supportPhone}</strong>
        </div>
      </div>
    </div>
  );
};

