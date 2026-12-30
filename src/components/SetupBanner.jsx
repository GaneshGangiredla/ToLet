import { AlertTriangle, ExternalLink } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export default function SetupBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-sm text-amber-900">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Supabase not connected:</strong> Add <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">VITE_SUPABASE_ANON_KEY</code> to <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">.env</code> and run{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">supabase/schema.sql</code> to enable live database, auth, and image uploads.
          </span>
        </div>
        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-amber-800 hover:text-amber-950 underline"
        >
          Supabase Dashboard <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
