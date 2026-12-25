export type TemplateId="cyber"|"minimal"|"bento"|"executive";
export type Plan="free"|"pro";
export interface Project{id:string;title:string;description:string;image:string;technologies:string[];url:string;repo:string}
export interface Education{id:string;institution:string;degree:string;start:string;end:string;description:string}
export interface Experience{id:string;title:string;company:string;start:string;end:string;description:string}
export interface Appearance{accent:string;background:string;font:"modern"|"editorial"|"technical"|"elegant";radius:number;sections:string[];hidden:string[]}
export interface PortfolioData{
 name:string;title:string;intro:string;about:string;photo:string;email:string;location:string;
 skills:string[];education:Education[];experience:Experience[];projects:Project[];
 socials:{github:string;linkedin:string;website:string;twitter:string};
 template:TemplateId;appearance:Appearance;slug:string;published:boolean;updatedAt:string;publishedAt:string|null;
}
export interface TemplateMeta{id:TemplateId;name:string;description:string;plan:Plan;audience:string}
export const TEMPLATES:TemplateMeta[]=[
 {id:"cyber",name:"Cyber Professional",description:"Dark navy, cyan accents and clean technical cards for security and IT profiles.",plan:"free",audience:"Cybersecurity students, developers, IT professionals"},
 {id:"minimal",name:"Minimal Professional",description:"Editorial light layout with elegant typography and generous whitespace.",plan:"free",audience:"Students, graduates and professionals"},
 {id:"bento",name:"Developer Bento",description:"Modular violet bento grid with a distinctive creative hero.",plan:"pro",audience:"Developers, freelancers, creative professionals"},
 {id:"executive",name:"Executive",description:"Premium black and gold identity with refined, sophisticated spacing.",plan:"pro",audience:"Consultants, experienced professionals, business owners"},
];
export const DEFAULT_APPEARANCE:Appearance={accent:"#39D5FF",background:"#080D18",font:"modern",radius:16,sections:["about","skills","projects","education","experience","contact"],hidden:[]};
export const uid=()=>Math.random().toString(36).slice(2,10);
export const SAMPLE:PortfolioData={
 name:"Ammar Zia",title:"Cybersecurity Student and Developer",
 intro:"Exploring cybersecurity, programming and computer networks.",
 about:"I am a BS Cyber Security student who builds practical tools while studying how systems, networks and attacks actually work. My projects turn coursework into working software: visualizers, study platforms and web applications I can demonstrate, explain and improve.",
 photo:"",email:"hello@example.com",location:"Pakistan",
 skills:["C++","Python","Networking","Web Development","Cybersecurity Fundamentals"],
 education:[{id:"e1",institution:"University of Sargodha",degree:"BS Cyber Security",start:"2026",end:"2030",description:"Semester 1 — Programming Fundamentals, Introduction to Cyber Security, ICT and Computer Networks."}],
 experience:[],
 projects:[
  {id:"p1",title:"Network Visualizer",description:"Interactive visualization of packets, routing and common network attacks for classroom learning.",image:"",technologies:["JavaScript","Canvas","Networking"],url:"",repo:""},
  {id:"p2",title:"C++ Programming Projects",description:"Console applications covering arrays, matrices, file handling and problem-solving drills.",image:"",technologies:["C++","Algorithms"],url:"",repo:""},
  {id:"p3",title:"Cybersecurity Study Platform",description:"Notes, quizzes and revision tools built from my own coursework for fellow students.",image:"",technologies:["Next.js","TypeScript"],url:"",repo:""},
  {id:"p4",title:"Personal Portfolio Builder",description:"AstroPages — a no-code builder that lets students publish a professional portfolio in minutes.",image:"",technologies:["Next.js","Supabase","Vercel"],url:"",repo:""},
 ],
 socials:{github:"https://github.com/AmmarZia129",linkedin:"",website:"",twitter:""},
 template:"cyber",appearance:{...DEFAULT_APPEARANCE},slug:"ammar-zia",published:false,updatedAt:new Date().toISOString(),publishedAt:null,
};
export const emptyPortfolio=(name=""):PortfolioData=>({...structuredClone(SAMPLE),name,title:"",intro:"",about:"",email:"",skills:[],education:[],experience:[],projects:[],socials:{github:"",linkedin:"",website:"",twitter:""},slug:"",published:false,publishedAt:null,updatedAt:new Date().toISOString()});
