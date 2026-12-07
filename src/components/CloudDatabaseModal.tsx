import React, { useState, useEffect } from 'react';
import {
  isCloudConnected,
  setCustomSupabaseCredentials,
  getStoredCredentials,
  CloudService,
  CloudDiagnostics,
  PICKIT_SUPABASE_SCHEMA_SQL
} from '../services/supabase';
import { useApp } from '../context/AppContext';
import {
  X,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Sparkles,
  Wifi,
  WifiOff,
  Zap,
  RefreshCw,
  UploadCloud
} from 'lucide-react';

interface CloudDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectionChange: () => void;
}

export const CloudDatabaseModal: React.FC<CloudDatabaseModalProps> = ({
  isOpen,
  onClose,
  onConnectionChange
}) => {
  const { syncLocalToCloud } = useApp();

  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [diagnostics, setDiagnostics] = useState<CloudDiagnostics | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);

  const runDiagnostics = async (targetUrl: string, targetKey: string) => {
    if (!isCloudConnected() || !targetUrl || !targetKey) {
      setIsConnected(false);
      setDiagnostics(null);
      return null;
    }
    setTesting(true);
    const diag = await CloudService.getDiagnostics(targetUrl, targetKey);
    setTesting(false);
    setDiagnostics(diag);
    setIsConnected(diag.connected);
    return diag;
  };

  useEffect(() => {
    if (!isOpen) return;
    const creds = getStoredCredentials();
    setUrl(creds.url);
    setKey(creds.key);
    setStatusMessage(null);
    runDiagnostics(creds.url, creds.key);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !key.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter both Supabase URL and Anon / Publishable Key.' });
      return;
    }

    setStatusMessage(null);
    setCustomSupabaseCredentials(url.trim(), key.trim());
    const diag = await runDiagnostics(url.trim(), key.trim());

    if (diag?.connected) {
      setStatusMessage({
        type: 'success',
        text: 'Connected! Real-time multi-phone sync across shops, orders, profiles & service areas is live.'
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: diag?.message || 'Could not verify Supabase tables yet.'
      });
    }
    onConnectionChange();
  };

  const handleSyncLocalNow = async () => {
    setSyncing(true);
    setStatusMessage(null);
    try {
      const res = await syncLocalToCloud();
      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: `Synced ${res.syncedCounts.shops} shops, ${res.syncedCounts.orders} orders & ${res.syncedCounts.profiles} profiles to Supabase!`
        });
        onConnectionChange();
      } else {
        setStatusMessage({
          type: 'error',
          text: 'Could not push local data. Ensure Supabase is reachable and the SQL Schema has been run.'
        });
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = () => {
    setCustomSupabaseCredentials('', '');
    const creds = getStoredCredentials();
    setUrl(creds.url);
    setKey(creds.key);
    setIsConnected(false);
    setDiagnostics(null);
    setStatusMessage({
      type: 'success',
      text: 'Cleared custom overrides. App is running cleanly in Local Storage fallback until Supabase connects.'
    });
    onConnectionChange();
  };

  const handleCopySchemaSql = () => {
    navigator.clipboard.writeText(PICKIT_SUPABASE_SCHEMA_SQL);
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2500);
  };

  const tablePillStyle = (state?: 'ok' | 'missing' | 'error') => {
    if (state === 'ok') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (state === 'missing') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-rose-100 text-rose-700 border-rose-200';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm text-white">Supabase Cloud Database</h3>
                {isConnected ? (
                  <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-bold px-1.5 py-0.2 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                    LIVE
                  </span>
                ) : (
                  <span className="bg-amber-500/20 text-amber-300 text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                    LOCAL MODE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">Multi-phone real-time sync via Supabase PostgreSQL</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close database modal"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Status Alert Banner */}
          <div
            className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs ${
              isConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {isConnected ? (
              <Wifi className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">
                  {isConnected ? 'Real-Time Cloud Sync Active' : 'Local Storage Mode (Supabase Offline)'}
                </p>
                <button
                  type="button"
                  onClick={() => runDiagnostics(url, key)}
                  disabled={testing}
                  className="text-[10px] font-bold underline flex items-center gap-1 shrink-0"
                >
                  <RefreshCw className={`w-3 h-3 ${testing ? 'animate-spin' : ''}`} />
                  <span>Recheck</span>
                </button>
              </div>
              <p className="text-[11px] opacity-90">
                {diagnostics?.message ||
                  'Checking connection to Supabase project and schema tables...'}
              </p>

              {diagnostics?.dnsBlockedHint && (
                <p className="text-[10px] bg-white/80 text-amber-950 p-2 rounded-xl border border-amber-200 leading-snug">
                  <strong>Network / ISP DNS Hint:</strong> If your Supabase project is active on supabase.com, turn on{' '}
                  <strong>Use secure DNS (Cloudflare 1.1.1.1 / Google DNS)</strong> in Chrome/Edge or Windows Network settings so <code>*.supabase.co</code> resolves cleanly.
                </p>
              )}
            </div>
          </div>

          {/* Per-Table Live Status Grid */}
          {diagnostics && (
            <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 uppercase">
                <span>Supabase Schema Tables Status</span>
                <span>{diagnostics.reachable ? 'Host Reachable' : 'Host Unreachable'}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                {(['shops', 'orders', 'profiles', 'service_areas', 'platform_settings'] as const).map(
                  (tbl) => (
                    <span
                      key={tbl}
                      className={`px-2 py-0.5 rounded-lg border font-mono ${tablePillStyle(
                        diagnostics.tables[tbl]
                      )}`}
                    >
                      {tbl}: {diagnostics.tables[tbl]}
                    </span>
                  )
                )}
              </div>
            </div>
          )}

          {statusMessage && (
            <div
              className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Form to Connect Supabase */}
          <form onSubmit={handleTestAndSave} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Supabase Project URL <span className="text-rose-500">*</span>
              </label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-project-id.supabase.co"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Supabase Publishable / Anon Key <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="sb_publishable_... or eyJhbGciOi..."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
              >
                Reset
              </button>

              <button
                type="submit"
                disabled={testing}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 active:scale-95 transition flex items-center justify-center gap-1.5"
              >
                <Zap className={`w-3.5 h-3.5 ${testing ? 'animate-bounce' : ''}`} />
                <span>{testing ? 'Verifying...' : 'Verify & Connect Supabase'}</span>
              </button>
            </div>
          </form>

          {/* Push local stores/orders/profiles to Supabase */}
          {isConnected && (
            <button
              type="button"
              onClick={handleSyncLocalNow}
              disabled={syncing}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <UploadCloud className={`w-4 h-4 text-emerald-400 ${syncing ? 'animate-bounce' : ''}`} />
              <span>{syncing ? 'Syncing to Cloud...' : 'Push Local Stores, Orders & Profiles to Supabase'}</span>
            </button>
          )}

          {/* Setup Guide */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Supabase SQL Setup (Run Once)</span>
              </span>

              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-emerald-700 font-bold flex items-center gap-0.5 hover:underline"
              >
                <span>Open Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600">
              <li>Open your project in <strong>Supabase Dashboard → SQL Editor</strong>.</li>
              <li>Click <strong>New Query</strong>, paste the full SQL schema below, and click <strong>Run</strong> (safe to re-run anytime).</li>
              <li>If your network blocks <code>*.supabase.co</code>, enable <strong>Use secure DNS (1.1.1.1 / Google DNS)</strong> in browser settings and click <strong>Recheck</strong>.</li>
            </ol>

            <button
              onClick={handleCopySchemaSql}
              className="w-full mt-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              {copiedSchema ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Full SQL Schema Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Full SQL Schema (5 Tables + Realtime + RLS)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
