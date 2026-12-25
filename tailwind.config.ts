import type {Config} from "tailwindcss";
const v=(name:string)=>`rgb(var(--${name}) / <alpha-value>)`;
const config:Config={
 darkMode:"class",
 content:["./src/**/*.{ts,tsx}"],
 theme:{extend:{
  colors:{
   background:v("background"),foreground:v("foreground"),
   card:{DEFAULT:v("card"),foreground:v("card-foreground")},
   surface:v("surface"),
   muted:{DEFAULT:v("muted"),foreground:v("muted-foreground")},
   border:v("border"),
   primary:{DEFAULT:v("primary"),foreground:v("primary-foreground")},
   secondary:{DEFAULT:v("secondary"),foreground:v("secondary-foreground")},
   accent:{DEFAULT:v("accent"),foreground:v("accent-foreground")},
   destructive:{DEFAULT:v("destructive"),foreground:v("destructive-foreground")},
   ring:v("ring"),
   /* Legacy aliases mapped to tokens so existing chrome themes automatically */
   ink:v("background"),mist:v("foreground"),muted2:v("muted-foreground"),violet2:v("violet"),
  },
  borderColor:{DEFAULT:v("border")},
  fontFamily:{sans:["Inter","system-ui","sans-serif"],display:["Sora","Inter","sans-serif"],serif2:["Playfair Display","Georgia","serif"],mono2:["JetBrains Mono","monospace"]},
  boxShadow:{glow:"0 0 60px rgb(var(--accent)/.18)",card2:"0 20px 50px rgb(0 0 0/.18)"},
 }},
 plugins:[],
};
export default config;
