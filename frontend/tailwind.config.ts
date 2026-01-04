import type { Config } from "tailwindcss";

export default {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                obsidian: {
                    void: '#030303',
                    base: '#050505',
                    elevated: '#0a0a0a',
                    surface: '#111111',
                },
                electric: {
                    indigo: '#6366f1',
                    'indigo-glow': '#818cf8',
                },
                plasma: {
                    cyan: '#22d3ee',
                },
                nova: {
                    purple: '#a855f7',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['Geist Mono', 'Fira Code', 'monospace'],
            },
            backdropBlur: {
                '2xl': '40px',
                '3xl': '64px',
            },
            animation: {
                'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
            },
            keyframes: {
                'pulse-glow': {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.5' },
                },
            },
        },
    },
    plugins: [],
} satisfies Config;
