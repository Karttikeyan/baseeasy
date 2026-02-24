import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: '#0a1628',
          card: '#172640',
          border: '#2d3f5f',
          blue: '#0052FF',
          cyan: '#00D4FF',
          'base-blue': '#0052FF',  // AGREGADO para vault-base-blue
          text: {
            primary: '#ffffff',
            secondary: '#94a3b8',
          },
          'text-primary': '#ffffff',    // AGREGADO
          'text-secondary': '#94a3b8',  // AGREGADO
          'text-muted': '#94a3b8',
        }
      },
      backgroundImage: {
        'gradient-blue': 'linear-gradient(135deg, #0052FF 0%, #00D4FF 100%)',
      }
    },
  },
  plugins: [],
} satisfies Config;
