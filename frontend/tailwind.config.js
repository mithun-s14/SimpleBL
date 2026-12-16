/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#1B5E20',
          'green-light': '#E5EFE5',
          'green-dark': '#123F16',
          coral: '#D85A30',
          'coral-light': '#FAECE7',
          'coral-dark': '#4A1B0C',
          'amber-light': '#FAEEDA',
          'amber-dark': '#633806',
        },
        // warm grey page + dark answer panels
        page: '#e8e9e3',
        surface: '#fbfbf8',
        line: '#d6d7cf',
        panel: {
          DEFAULT: '#141612',
          line: '#2a2d24',
          divider: '#1f2119',
          text: '#eceee6',
          body: '#cfd2c6',
          side: '#b5b9ab',
          muted: '#8d917f',
          faint: '#6d7163',
        },
        // accents readable on the dark panel
        ondark: {
          green: '#81C784',
          amber: '#f5c242',
          coral: '#ff8a63',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Bricolage Grotesque', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        content: '720px',
        thread: '800px',
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        float: '0 24px 64px rgba(0,0,0,.18), 0 4px 12px rgba(0,0,0,.08)',
        soft: '0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.04)',
        dock: '0 16px 40px rgba(0,0,0,.12)',
      },
    },
  },
  plugins: [],
};
