import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import Header from './components/Header';
import SearchPanel from './components/SearchPanel';
import AuthModal from './components/AuthModal';
import DiscussPanel from './components/DiscussPanel';
import { supabase } from './supabase';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [page, setPage] = useState<'search' | 'discuss'>('search');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-page relative">
      <img
        src={`${import.meta.env.BASE_URL}simplebl_logo.png`}
        alt=""
        aria-hidden="true"
        className="fixed -right-10 -bottom-16 w-[520px] opacity-[0.07] mix-blend-multiply pointer-events-none select-none"
      />
      <Header
        page={page}
        onPage={setPage}
        email={session?.user.email ?? null}
        onLogin={() => setShowAuth(true)}
        onLogout={() => supabase.auth.signOut()}
      />
      {/* hidden, not unmounted, so each tab keeps its state when switching */}
      <div hidden={page !== 'search'}>
        <SearchPanel
          active={page === 'search'}
          userId={session?.user.id ?? null}
          onRequireLogin={() => setShowAuth(true)}
        />
      </div>
      <div className="relative max-w-thread mx-auto px-6 pt-2 pb-16" hidden={page !== 'discuss'}>
        <DiscussPanel />
      </div>
      {showAuth && <AuthModal onDone={() => setShowAuth(false)} />}
    </div>
  );
}
