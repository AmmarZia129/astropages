/* AstroPages shared content schema + template registry.
   Content is separate from presentation: every template renders the same
   PortfolioData, so switching templates never erases user content. */

export type Plan="free"|"pro";
export type ThemePreference="light"|"dark"|"system";
/** How a published portfolio picks its own light/dark appearance,
 *  independent of the AstroPages app theme. */
export type PortfolioMode="light"|"dark"|"system"|"template-default";

export type TemplateId=
  |"astro-minimal"|"developer-terminal"|"bento-grid"|"creative-studio"
  |"cyber-neon"|"corporate-executive"|"glass-studio"|"editorial-magazine"
  |"student-launch"|"photography-gallery"|"freelancer-pro"|"cosmic-motion"
  /* Legacy ids from the original 4-template library. They stay valid forever
     so already-published portfolios keep rendering (see LEGACY_TEMPLATE_MAP). */
  |"cyber"|"minimal"|"bento"|"executive";

export type TemplateCategory="Developer"|"Creative"|"Student"|"Professional"|"Freelancer"|"Photography";
export const TEMPLATE_CATEGORIES:("All"|TemplateCategory)[]=["All","Developer","Creative","Student","Professional","Freelancer","Photography"];

export interface Project{id:string;title:string;description:string;image:string;technologies:string[];url:string;repo:string;
  /* Case-study extension (all optional so older portfolios keep loading) */
  slug?:string;screenshots?:string[];category?:string;role?:string;duration?:string;
  problem?:string;solution?:string;process?:string;challenges?:string;results?:string;lessons?:string;featured?:boolean}
export interface Education{id:string;institution:string;degree:string;start:string;end:string;description:string}
export interface Experience{id:string;title:string;company:string;start:string;end:string;description:string}
export interface Certification{id:string;name:string;issuer:string;year:string;url:string}
export interface Achievement{id:string;title:string;description:string;year:string}
export interface CustomSection{id:string;title:string;body:string}
export interface ContactSettings{enabled:boolean;showEmail:boolean}

export interface Appearance{
  accent:string;                 /* primary colour */
  secondary?:string;             /* secondary colour */
  background:string;             /* background colour */
  bgGradient?:string;            /* gradient preset id, "" / undefined = none */
  font:"modern"|"editorial"|"technical"|"elegant";
  fontSize?:number;              /* base size scale, 14–20 (default 16) */
  radius:number;
  sections:string[];hidden:string[];
  mode?:PortfolioMode;           /* independent portfolio light/dark choice */
  heroLayout?:"split"|"centered"|"minimal";
  projectLayout?:"grid"|"list"|"masonry";
  animations?:boolean;           /* decorative animation toggle */
  buttonStyle?:"solid"|"outline"|"pill";
  cardStyle?:"flat"|"bordered"|"elevated";
  sectionSpacing?:"compact"|"comfortable"|"spacious";
}

export interface PortfolioData{
 name:string;title:string;intro:string;about:string;photo:string;email:string;location:string;
 availability?:string;           /* e.g. "Open to internships" — shown by Student/Freelancer templates */
 skills:string[];education:Education[];experience:Experience[];projects:Project[];
 certifications?:Certification[];achievements?:Achievement[];customSections?:CustomSection[];
 languages?:string[];phone?:string;
 sectionTitles?:Record<string,string>;
 contact?:ContactSettings;
 resumePublic?:boolean;resumeUrl?:string; /* uploaded PDF, only public when resumePublic */
 socials:{github:string;linkedin:string;website:string;twitter:string};
 template:TemplateId;appearance:Appearance;slug:string;published:boolean;updatedAt:string;publishedAt:string|null;
 branding?:boolean;
}

export interface TemplateMeta{
  id:TemplateId;name:string;description:string;plan:Plan;audience:string;
  category:TemplateCategory;
  tone:"light"|"dark";           /* the template's own default appearance */
  persona:string;                /* demo persona key (src/lib/personas.ts) */
}

/** The 12-template registry. Add new templates here + a renderer in
 *  PortfolioView; the editor/gallery pick them up automatically. */
export const TEMPLATES:TemplateMeta[]=[
 {id:"astro-minimal",name:"Astro Minimal",description:"Clean typography, a large name and introduction, and a simple project grid.",plan:"free",audience:"Students and professionals",category:"Professional",tone:"light",persona:"job-seeker"},
 {id:"developer-terminal",name:"Developer Terminal",description:"Dark terminal-style introduction, monospace type and GitHub project cards.",plan:"free",audience:"Developers and CS students",category:"Developer",tone:"dark",persona:"developer"},
 {id:"bento-grid",name:"Bento Grid",description:"Asymmetrical modular cards for profile, skills, projects and experience.",plan:"pro",audience:"Developers, freelancers, creatives",category:"Developer",tone:"dark",persona:"developer"},
 {id:"creative-studio",name:"Creative Studio",description:"Bold editorial typography with large, alternating project layouts.",plan:"pro",audience:"Designers and artists",category:"Creative",tone:"light",persona:"designer"},
 {id:"cyber-neon",name:"Cyber Neon",description:"Futuristic dark identity, cyan and violet accents, grid backdrop, skill indicators.",plan:"free",audience:"Cybersecurity students, developers, IT professionals",category:"Developer",tone:"dark",persona:"cs-student"},
 {id:"corporate-executive",name:"Corporate Executive",description:"Professional navy palette, experience timeline, education and a printable CV.",plan:"pro",audience:"Job seekers, consultants, experienced professionals",category:"Professional",tone:"light",persona:"job-seeker"},
 {id:"glass-studio",name:"Glass Studio",description:"Frosted glass cards layered over soft gradient backgrounds.",plan:"pro",audience:"Designers, freelancers, creatives",category:"Creative",tone:"dark",persona:"designer"},
 {id:"editorial-magazine",name:"Editorial Magazine",description:"Magazine typography, large headlines and asymmetrical case-study layouts.",plan:"pro",audience:"Writers and photographers",category:"Creative",tone:"light",persona:"photographer"},
 {id:"student-launch",name:"Student Launch",description:"Education-first layout with semester projects, skills and internship availability.",plan:"free",audience:"University students",category:"Student",tone:"light",persona:"cs-student"},
 {id:"photography-gallery",name:"Photography Gallery",description:"Full-width imagery, a masonry gallery and an image lightbox.",plan:"pro",audience:"Photographers and visual artists",category:"Photography",tone:"dark",persona:"photographer"},
 {id:"freelancer-pro",name:"Freelancer Pro",description:"Strong call-to-action, services and packages, featured work and a contact form.",plan:"pro",audience:"Freelancers and consultants",category:"Freelancer",tone:"light",persona:"freelancer"},
 {id:"cosmic-motion",name:"Cosmic Motion",description:"Subtle starfield, gradient hero and floating project cards.",plan:"free",audience:"Students, developers, creatives",category:"Student",tone:"dark",persona:"cs-student"},
];

/** Original template ids -> their modern equivalents. Published portfolios
 *  stored with a legacy id render through the mapped template. */
export const LEGACY_TEMPLATE_MAP:Record<string,TemplateId>={
  cyber:"cyber-neon",minimal:"astro-minimal",bento:"bento-grid",executive:"corporate-executive",
};
export function resolveTemplateId(id:string|undefined|null):TemplateId{
  if(!id)return"astro-minimal";
  if(TEMPLATES.some(t=>t.id===id))return id as TemplateId;
  return LEGACY_TEMPLATE_MAP[id]??"astro-minimal";
}
export function templateMeta(id:string|undefined|null):TemplateMeta{
  const rid=resolveTemplateId(id);
  return TEMPLATES.find(t=>t.id===rid)??TEMPLATES[0];
}

export const DEFAULT_APPEARANCE:Appearance={
  accent:"#39D5FF",secondary:"#8B5CF6",background:"#080D18",bgGradient:"",
  font:"modern",fontSize:16,radius:16,
  sections:["about","skills","projects","education","experience","certifications","achievements","contact"],hidden:[],
  mode:"template-default",heroLayout:"split",projectLayout:"grid",animations:true,
};
/** Fill in defaults for portfolios saved before newer appearance fields existed. */
export function normalizeAppearance(a:Partial<Appearance>|undefined|null):Appearance{
  return {...DEFAULT_APPEARANCE,...(a??{}),
    sections:a?.sections?.length?a.sections:[...DEFAULT_APPEARANCE.sections],
    hidden:a?.hidden??[]};
}
export const SECTION_LABELS:Record<string,string>={about:"About",skills:"Skills",projects:"Projects",
 education:"Education",experience:"Experience",certifications:"Certifications",achievements:"Achievements",contact:"Contact"};
export function sectionLabel(d:PortfolioData,id:string):string{
  if(id.startsWith("custom:"))return d.customSections?.find(c=>"custom:"+c.id===id)?.title||"Custom section";
  return d.sectionTitles?.[id]||SECTION_LABELS[id]||id;
}
export function normalizePortfolio(d:PortfolioData):PortfolioData{
  const appearance=normalizeAppearance(d.appearance);
  const customSections=d.customSections??[];
  /* Keep section order complete: append any known/custom section missing from
     an older saved order, drop ids that no longer exist. */
  const known=[...DEFAULT_APPEARANCE.sections,...customSections.map(c=>"custom:"+c.id)];
  const sections=[...appearance.sections.filter(x=>known.includes(x)),
    ...known.filter(x=>!appearance.sections.includes(x))];
  return {...d,appearance:{...appearance,sections},
    certifications:d.certifications??[],achievements:d.achievements??[],customSections,
    languages:d.languages??[],phone:d.phone??"",sectionTitles:d.sectionTitles??{},
    contact:d.contact??{enabled:true,showEmail:true},
    resumePublic:d.resumePublic??false,resumeUrl:d.resumeUrl??"",
    projects:(d.projects??[]).map(pr=>({screenshots:[],featured:false,...pr}))};
}

export const uid=()=>Math.random().toString(36).slice(2,10);
/* Fictional demo sample — never put a real person's details here. */
export const SAMPLE:PortfolioData={
 name:"Alex Carter",title:"Cybersecurity Student and Developer",
 intro:"Exploring cybersecurity, programming and computer networks.",
 about:"I am a BS Cyber Security student who builds practical tools while studying how systems, networks and attacks actually work. My projects turn coursework into working software: visualizers, study platforms and web applications I can demonstrate, explain and improve.",
 photo:"",email:"hello@example.com",location:"Your City",availability:"Open to internships",
 skills:["C++","Python","Networking","Web Development","Cybersecurity Fundamentals"],
 education:[{id:"e1",institution:"City University",degree:"BS Cyber Security",start:"2026",end:"2030",description:"Semester 1 — Programming Fundamentals, Introduction to Cyber Security, ICT and Computer Networks."}],
 experience:[],
 projects:[
  {id:"p1",title:"Network Visualizer",description:"Interactive visualization of packets, routing and common network attacks for classroom learning.",image:"",technologies:["JavaScript","Canvas","Networking"],url:"",repo:""},
  {id:"p2",title:"C++ Programming Projects",description:"Console applications covering arrays, matrices, file handling and problem-solving drills.",image:"",technologies:["C++","Algorithms"],url:"",repo:""},
  {id:"p3",title:"Cybersecurity Study Platform",description:"Notes, quizzes and revision tools built from my own coursework for fellow students.",image:"",technologies:["Next.js","TypeScript"],url:"",repo:""},
  {id:"p4",title:"Personal Portfolio Builder",description:"AstroPages — a no-code builder that lets students publish a professional portfolio in minutes.",image:"",technologies:["Next.js","Supabase","Vercel"],url:"",repo:""},
 ],
 certifications:[],achievements:[],customSections:[],languages:["English"],phone:"",sectionTitles:{},contact:{enabled:true,showEmail:true},resumePublic:false,resumeUrl:"",
 socials:{github:"https://github.com",linkedin:"",website:"",twitter:""},
 template:"cyber-neon",appearance:{...DEFAULT_APPEARANCE},slug:"alex-carter",published:false,updatedAt:new Date().toISOString(),publishedAt:null,
};
export const emptyPortfolio=(name=""):PortfolioData=>({...structuredClone(SAMPLE),name,title:"",intro:"",about:"",email:"",availability:"",skills:[],education:[],experience:[],projects:[],certifications:[],achievements:[],customSections:[],languages:[],socials:{github:"",linkedin:"",website:"",twitter:""},slug:"",published:false,publishedAt:null,updatedAt:new Date().toISOString()});
