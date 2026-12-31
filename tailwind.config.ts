import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-newsreader)', 'Georgia', 'serif'],
        hand: ['var(--font-gaegu)', 'Comic Sans MS', 'cursive'],
      },
    },
  },
};

export default config;
