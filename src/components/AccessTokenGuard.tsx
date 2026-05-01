import React, { useEffect, useState } from 'react';
import { Key, Loader2, LogOut } from 'lucide-react';
import { clearAccessToken, getAccessToken, setAccessToken, verifyAccessToken } from '../services/auth';

type Status = 'checking' | 'unauthorized' | 'authorized';

export function AccessTokenGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const existing = getAccessToken();
    if (!existing) {
      setStatus('unauthorized');
      return;
    }
    verifyAccessToken(existing)
      .then(ok => {
        if (ok) {
          setStatus('authorized');
        } else {
          clearAccessToken();
          setStatus('unauthorized');
        }
      })
      .catch(() => setStatus('unauthorized'));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const ok = await verifyAccessToken(tokenInput.trim());
      if (!ok) {
        setError('Invalid access token. Please try again.');
        return;
      }
      setAccessToken(tokenInput.trim());
      setStatus('authorized');
    } catch (err: any) {
      setError(err?.message || 'Failed to verify token.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (status === 'unauthorized') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <form
          onSubmit={handleSubmit}
          className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Key className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2 text-center">Access Token Required</h2>
          <p className="text-sm text-slate-600 mb-6 text-center">
            This deployment is private. Enter the access token shared with you to continue.
          </p>

          <label className="block text-sm font-medium text-slate-700 mb-1">Access token</label>
          <input
            type="password"
            value={tokenInput}
            onChange={e => setTokenInput(e.target.value)}
            autoFocus
            placeholder="Paste your access token"
            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 mb-3"
          />

          {error && (
            <div className="p-3 mb-3 text-sm text-red-700 bg-red-50 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !tokenInput.trim()}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      {children}
      <button
        onClick={() => {
          clearAccessToken();
          setStatus('unauthorized');
        }}
        title="Sign out"
        className="fixed bottom-4 right-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-full p-2 shadow-sm z-50"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </>
  );
}
