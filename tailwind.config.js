/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Inter', 'system-ui', '-apple-system', 'sans-serif']
      },
      colors: {
        clinical: {
          canvas: '#F5F6F7',
          surface: '#FFFFFF',
          border: '#E5E7EB',
          ink: '#111827',
          muted: '#6B7280',
          teal: '#0F766E',
          'teal-dark': '#0D625B',
          'teal-soft': '#F0FDFA',
          'teal-ring': '#99F6E4'
        }
      },
      boxShadow: {
        clinical: '0 1px 2px rgba(17, 24, 39, 0.04)',
        sheet: '0 12px 32px -8px rgba(17, 24, 39, 0.28), 0 1px 3px rgba(17, 24, 39, 0.12)'
      }
    }
  },
  plugins: []
}
