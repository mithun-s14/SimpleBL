type Page = 'search' | 'discuss';

interface HeaderProps {
  page: Page;
  onPage: (page: Page) => void;
  email: string | null;
  onLogin: () => void;
  onLogout: () => void;
}

const PAGES: [Page, string][] = [
  ['search', 'Ask'],
  ['discuss', 'Discuss a study'],
];

export default function Header({ page, onPage, email, onLogin, onLogout }: HeaderProps) {
  return (
    <header className="relative flex items-center justify-between gap-4 max-w-thread mx-auto px-6 py-[18px]">
      <button
        onClick={() => onPage('search')}
        className="flex items-center gap-2 font-display font-extrabold text-[17px] tracking-tight text-gray-900"
      >
        <img
          src={`${import.meta.env.BASE_URL}simplebl_logo.png`}
          alt=""
          className="w-[26px] h-[26px] mix-blend-multiply"
        />
        SimpleBL
      </button>
      <nav className="flex items-center gap-1 text-[13px]">
        {PAGES.map(([p, label]) => (
          <button
            key={p}
            onClick={() => onPage(p)}
            aria-current={page === p ? 'page' : undefined}
            className={`px-3 py-1.5 rounded-full transition-colors duration-150 ${
              page === p ? 'bg-surface text-gray-900 shadow-soft' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {label}
          </button>
        ))}
        <span className="w-px h-4 bg-line mx-2" aria-hidden="true" />
        {email ? (
          <button onClick={onLogout} title={email} className="px-1 text-gray-500 hover:text-gray-900">
            Log out
          </button>
        ) : (
          <button onClick={onLogin} className="px-1 font-medium text-brand-green hover:underline">
            Log in
          </button>
        )}
      </nav>
    </header>
  );
}
