/** @type {import('tailwindcss').Config} */
export default {
  content: ['./*.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: '#FFC247', soft: '#FFD57F', deep: '#E0A12A' },
        ember: { DEFAULT: '#FF963D', deep: '#F07A1A' },
        ink: { DEFAULT: '#11131B', 950: '#0B0D13', 900: '#11131B' },
        surface: { DEFAULT: '#1C1F2B', 2: '#232736', 3: '#2B3042' },
        line: { DEFAULT: 'rgba(255,255,255,0.07)', strong: 'rgba(255,255,255,0.12)' },
        fg: { DEFAULT: '#F5F5F7', muted: '#A1A1B2', faint: '#6E7084' },
        ok: '#4ADE9B',
        danger: '#FF6B6B',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Outfit Variable"', 'Outfit', '"Inter Variable"', 'sans-serif'],
      },
      borderRadius: { xl: '14px', '2xl': '18px', '3xl': '24px' },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.55)',
        glow: '0 0 0 1px rgba(255,194,71,0.35), 0 8px 28px -6px rgba(255,170,64,0.45)',
        'glow-sm': '0 4px 16px -4px rgba(255,170,64,0.5)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #FFC247 0%, #FF963D 100%)',
      },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        twinkle: { '0%,100%': { opacity: 0.25, transform: 'scale(0.8)' }, '50%': { opacity: 1, transform: 'scale(1)' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.2,.7,.2,1) both',
        twinkle: 'twinkle 2.4s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
      },
    },
  },
  plugins: [],
};
