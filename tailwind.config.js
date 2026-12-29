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
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        clinical: {
          canvas: '#F4F7F9',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          ink: '#0B1526',
          muted: '#475569',
          teal: '#0F766E',
          'teal-dark': '#0D5D56',
          'teal-soft': '#F0FDFA',
          'teal-ring': '#99F6E4',
          blue: '#1E40AF',
          amber: '#B45309'
        }
      },
      boxShadow: {
        clinical: '0 1px 2px 0 rgba(11, 21, 38, 0.04), 0 4px 16px -4px rgba(11, 21, 38, 0.06)',
        sheet: '0 8px 32px -8px rgba(11, 21, 38, 0.14), 0 2px 6px -2px rgba(11, 21, 38, 0.06)'
      }
    }
  },
  plugins: []
}
