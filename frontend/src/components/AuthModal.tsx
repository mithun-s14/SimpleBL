import { useState, FormEvent } from 'react';
import { supabase } from '../supabase';

interface AuthModalProps {
  onDone: () => void;
}

export default function AuthModal({ onDone }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    const { data, error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.href },
          });
    setLoading(false);
    if (error) setError(error.message);
    else if (data.session) onDone();
    else setNotice('Check your email to confirm your account, then log in.');
  };

  const inputClass =
    'mt-1 w-full px-3 py-2 bg-white border border-line rounded-lg text-[14px] text-gray-900 outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand-green focus:shadow-[0_0_0_3px_rgba(27,94,32,0.14)]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16181a]/30 backdrop-blur-[2px] px-4 animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onDone()}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'login' ? 'Log in' : 'Create an account'}
        className="bg-surface w-full max-w-sm rounded-[14px] border border-line shadow-float p-6 space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display font-extrabold text-[19px] tracking-tight text-gray-900">
            <img src={`${import.meta.env.BASE_URL}simplebl_logo.png`} alt="" className="w-6 h-6 mix-blend-multiply" />
            {mode === 'login' ? 'Log in' : 'Create an account'}
          </h2>
          <button
            type="button"
            onClick={onDone}
            aria-label="Close"
            className="w-7 h-7 grid place-items-center rounded-md text-gray-400 transition-colors duration-150 hover:bg-[#eeefe9] hover:text-gray-900"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <p className="text-[13px] text-gray-500 !mt-1">Save studies to your own library.</p>

        <label className="block">
          <span className="text-[13px] font-medium text-gray-600">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-[13px] font-medium text-gray-600">Password</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>

        {error && <p className="text-[13px] text-brand-coral">{error}</p>}
        {notice && <p className="text-[13px] text-brand-green">{notice}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-10 rounded-lg text-[14px] font-semibold bg-brand-green text-white transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? '…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        <p className="text-[13px] text-gray-500 text-center">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
              setNotice(null);
            }}
            className="font-medium text-brand-green hover:underline"
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </form>
    </div>
  );
}
