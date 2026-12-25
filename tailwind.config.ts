import type {Config} from "tailwindcss";
const config:Config={content:["./src/**/*.{ts,tsx}"],theme:{extend:{colors:{ink:"#080D18",surface:"#111A2B",card:"#172238",accent:"#39D5FF",violet2:"#8B5CF6",mist:"#F1F5F9",muted2:"#94A3B8"},fontFamily:{sans:["Inter","system-ui","sans-serif"],display:["Sora","Inter","sans-serif"],serif2:["Playfair Display","Georgia","serif"],mono2:["JetBrains Mono","monospace"]},boxShadow:{glow:"0 0 60px rgba(57,213,255,.18)",card2:"0 20px 50px rgba(0,0,0,.45)"}}},plugins:[]};
export default config;
