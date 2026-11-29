import React, { useState } from 'react';
import { KeyRound, Loader2, Mail, ShieldCheck, User, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { useApp } from '../context/AppContext';

type AuthMode = 'signin' | 'register' | 'reset';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    signInGoogleDirect,
    signInEmailPassword,
    registerEmailPassword,
    sendPasswordReset,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const formatFirebaseAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In above, or enable Email/Password under Firebase Authentication → Sign-in method.';
    }
    if (raw.includes('invalid-credential') || raw.includes('wrong-password') || raw.includes('user-not-found')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (raw.includes('email-already-in-use')) {
      return 'An account with this email already exists. Switch to Sign In instead.';
    }
    if (raw.includes('weak-password')) {
      return 'Password should be at least 6 characters long.';
    }
    return raw;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInEmailPassword(email, password);
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          setErrorMsg('Please enter your full name.');
          setSubmitting(false);
          return;
        }
        await registerEmailPassword(fullName, email, password);
      } else {
        await sendPasswordReset(email);
        setInfoMsg('Password reset link sent. Check your inbox.');
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060E1F]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1428] shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="px-6 pt-7 pb-5 text-center border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022]">
          <img
            src={BRAND_LOGO_URL}
            alt="30 Days of Python Code Quest logo"
            className="w-16 h-16 mx-auto rounded-full object-cover ring-2 ring-[#D4A84B]/70 mb-3"
            referrerPolicy="no-referrer"
          />
          <h2 id="auth-modal-title" className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
            30 Days of Python — Code Quest
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Learn. Practice. Build. Master Python.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Primary Google Sign-In */}
          <button
            type="button"
            onClick={() => void signInGoogleDirect()}
            className="w-full py-2.5 px-4 rounded-xl bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Continue with Google
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            <span className="bg-white dark:bg-[#0A1428] px-3 text-xs text-slate-400 whitespace-nowrap">
              or use email
            </span>
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071022]">
            {([
              { id: 'signin', label: 'Sign In' },
              { id: 'register', label: 'Register' },
              { id: 'reset', label: 'Reset' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                  mode === tab.id
                    ? 'bg-white dark:bg-[#112447] text-[#0A1931] dark:text-[#E4BA5E] shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="developer@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p className="text-xs text-emerald-700 dark:text-[#5FFFA8] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 dark:bg-[#112447] hover:bg-slate-800 dark:hover:bg-[#18315E] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'signin'
                ? 'Sign In with Email'
                : mode === 'register'
                ? 'Create Student Account'
                : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
