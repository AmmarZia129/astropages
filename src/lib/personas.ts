import type {PortfolioData,TemplateId} from "@/types";
import {DEFAULT_APPEARANCE,SAMPLE,templateMeta} from "@/types";

/* Fictional demo personas for template previews. All names, schools,
   employers and projects are invented sample content — no real people. */
const base=(p:Partial<PortfolioData>):PortfolioData=>({
  ...structuredClone(SAMPLE),photo:"",published:true,publishedAt:new Date().toISOString(),
  appearance:{...DEFAULT_APPEARANCE},...p,
});
const img=(seed:string)=>`https://picsum.photos/seed/${seed}/900/620`;

export const PERSONAS:Record<string,PortfolioData>={
 "cs-student":base({
  name:"Maya Rahman",title:"Computer Science Student",slug:"maya-rahman",
  intro:"Final-year CS student who turns coursework into working software — and documents everything.",
  about:"I study computer science with a focus on systems and security. Outside lectures I build small, finished tools: a packet visualizer my class now uses in labs, and a revision app with spaced repetition. I am looking for a summer internship where I can ship real code with a team.",
  email:"maya@example.com",location:"Lahore, Pakistan",availability:"Open to summer internships",
  skills:["Python","C++","SQL","Linux","Networking","Git","React"],
  education:[{id:"e1",institution:"Riverdale Institute of Technology",degree:"BS Computer Science",start:"2023",end:"2027",description:"CGPA 3.7. Relevant coursework: Operating Systems, Computer Networks, Databases, Information Security."}],
  experience:[{id:"x1",title:"Teaching Assistant — Programming Fundamentals",company:"Riverdale Institute of Technology",start:"2025",end:"Present",description:"Run weekly lab sessions for 40 first-year students; wrote the auto-grader for lab assignments."}],
  projects:[
   {id:"p1",title:"Packet Path Visualizer",description:"Step-by-step animation of DNS, TCP handshakes and routing decisions, built for our networks lab.",image:img("packetpath"),technologies:["TypeScript","Canvas"],url:"",repo:"https://github.com"},
   {id:"p2",title:"Recall — Spaced Repetition Revision",description:"Flashcard app that schedules reviews with the SM-2 algorithm and tracks weak topics per subject.",image:img("recallapp"),technologies:["React","IndexedDB"],url:"",repo:"https://github.com"},
   {id:"p3",title:"Campus Lost & Found",description:"Searchable lost-and-found board for 6,000 students with photo uploads and claim verification.",image:img("campuslost"),technologies:["Next.js","Supabase"],url:"",repo:""},
  ],
 }),
 "developer":base({
  name:"Daniel Osei",title:"Full-Stack Developer",slug:"daniel-osei",
  intro:"I build fast, boring-in-a-good-way web products: typed APIs, tested code, deploys that just work.",
  about:"Five years shipping production web apps for startups and agencies. I care about the unglamorous parts — migrations, observability, accessibility — because that is where products quietly succeed or fail.",
  email:"daniel@example.com",location:"Remote (GMT+1)",availability:"Available for contract work",
  skills:["TypeScript","Next.js","Node.js","PostgreSQL","Redis","Docker","AWS","Testing"],
  education:[{id:"e1",institution:"Northbridge University",degree:"BSc Software Engineering",start:"2016",end:"2020",description:"First-class honours. Final-year project: a real-time collaborative editor."}],
  experience:[
   {id:"x1",title:"Senior Full-Stack Developer",company:"Brightstack (SaaS)",start:"2022",end:"Present",description:"Lead developer on a billing platform processing 40k invoices a month; cut p95 API latency by 62%."},
   {id:"x2",title:"Web Developer",company:"Studio North Agency",start:"2020",end:"2022",description:"Built marketing sites and e-commerce builds for 20+ clients."},
  ],
  projects:[
   {id:"p1",title:"Ledgerline",description:"Double-entry accounting API with idempotent writes and a full audit trail.",image:img("ledgerline"),technologies:["Node.js","PostgreSQL","Redis"],url:"",repo:"https://github.com"},
   {id:"p2",title:"Deploywatch",description:"Slack alerts for failed deploys with one-click rollback links.",image:img("deploywatch"),technologies:["TypeScript","AWS Lambda"],url:"",repo:"https://github.com"},
   {id:"p3",title:"Formforge",description:"Type-safe form builder that generates validation schemas from a single definition.",image:img("formforge"),technologies:["React","Zod"],url:"",repo:""},
  ],
 }),
 "designer":base({
  name:"Sofia Marino",title:"Brand & Product Designer",slug:"sofia-marino",
  intro:"I design identities and interfaces with a strong point of view — and the systems to keep them consistent.",
  about:"Eight years across brand studios and product teams. My work sits where editorial typography meets product UX: bold first impressions, calm everyday screens.",
  email:"sofia@example.com",location:"Milan, Italy",availability:"Booking brand projects for next quarter",
  skills:["Brand Identity","UI Design","Typography","Design Systems","Figma","Art Direction","Motion"],
  education:[{id:"e1",institution:"Istituto di Design Visivo",degree:"BA Communication Design",start:"2013",end:"2017",description:"Graduated with honours; thesis on wayfinding systems for public transport."}],
  experience:[
   {id:"x1",title:"Senior Product Designer",company:"Finch Financial",start:"2021",end:"Present",description:"Own the design system used by four product squads; redesigned onboarding, lifting activation 18%."},
   {id:"x2",title:"Brand Designer",company:"Studio Alpina",start:"2017",end:"2021",description:"Identity and packaging for hospitality and food brands across Europe."},
  ],
  projects:[
   {id:"p1",title:"Finch — Banking, Reimagined",description:"A calm, editorial banking app: one typeface, two colours, zero clutter.",image:img("finchbank"),technologies:["Product","Design System"],url:"",repo:""},
   {id:"p2",title:"Osteria Lume Identity",description:"Hand-drawn wordmark and menu system for a family restaurant group.",image:img("osterialume"),technologies:["Branding","Print"],url:"",repo:""},
   {id:"p3",title:"Atlas Travel Editorial",description:"Art direction for a slow-travel magazine: grid, covers and photo essays.",image:img("atlastravel"),technologies:["Editorial","Art Direction"],url:"",repo:""},
  ],
 }),
 "photographer":base({
  name:"Jonas Lindqvist",title:"Documentary Photographer",slug:"jonas-lindqvist",
  intro:"Long-form photo stories about work, weather and the people who live with both.",
  about:"I photograph fishing crews, night-shift bakers and mountain rescue teams — people whose work happens while the rest of us sleep. Based in Bergen, available for assignments worldwide.",
  email:"jonas@example.com",location:"Bergen, Norway",availability:"Available for assignments",
  skills:["Documentary","Portraiture","Photo Essays","Editing","Drone (licensed)","Print"],
  education:[{id:"e1",institution:"Nordic School of Photography",degree:"Diploma in Photojournalism",start:"2012",end:"2014",description:"Mentored by working wire photographers; final project published in a national weekend magazine."}],
  experience:[
   {id:"x1",title:"Freelance Photographer",company:"Self-employed",start:"2015",end:"Present",description:"Assignments for magazines, NGOs and shipping companies in 14 countries."},
   {id:"x2",title:"Staff Photographer",company:"Fjordposten (regional newspaper)",start:"2014",end:"2015",description:"Daily news, sport and portrait assignments on deadline."},
  ],
  projects:[
   {id:"p1",title:"The Night Ferry",description:"Three winters aboard the coastal ferry — crew, cargo and 4 a.m. coffee.",image:img("nightferry"),technologies:["Photo Essay","35mm"],url:"",repo:""},
   {id:"p2",title:"Hands That Feed Us",description:"Portraits of bakers, fishers and farmers photographed at the start of their shifts.",image:img("handsfeed"),technologies:["Portrait Series"],url:"",repo:""},
   {id:"p3",title:"Above the Weather",description:"Aerial studies of fjords and high passes in changing light.",image:img("abovewx"),technologies:["Aerial","Landscape"],url:"",repo:""},
   {id:"p4",title:"Harbour Town",description:"A year in one small harbour: boats, seasons and the people between them.",image:img("harbourtown"),technologies:["Documentary"],url:"",repo:""},
  ],
 }),
 "freelancer":base({
  name:"Priya Nair",title:"Freelance Web Designer & Developer",slug:"priya-nair",
  intro:"I help small businesses launch websites that load fast, read clearly and turn visitors into enquiries.",
  about:"One-person studio, end to end: strategy, design, build and launch. No hand-offs, no account managers — you talk to the person doing the work, and most sites ship in three to five weeks.",
  email:"priya@example.com",location:"Kochi, India · working worldwide",availability:"2 project slots open this month",
  skills:["Web Design","Next.js","E-commerce","SEO","Copy Polish","Branding","Care Plans"],
  education:[{id:"e1",institution:"Kerala Technical University",degree:"BTech Computer Science",start:"2014",end:"2018",description:"Started freelancing in final year; never stopped."}],
  experience:[
   {id:"x1",title:"Founder / Designer-Developer",company:"Studio Priya",start:"2019",end:"Present",description:"60+ launches for clinics, cafés, coaches and local retailers across four countries."},
   {id:"x2",title:"Frontend Developer",company:"WebWorks Agency",start:"2018",end:"2019",description:"Built responsive marketing sites and landing pages."},
  ],
  projects:[
   {id:"p1",title:"Starter Site — from $490",description:"Five-page website for new businesses: design, copy polish, contact form, launch in 2 weeks.",image:img("startersite"),technologies:["Design","Build","Launch"],url:"",repo:""},
   {id:"p2",title:"Shop Launch — from $1,290",description:"Full online store with payments, shipping rules and training videos for your team.",image:img("shoplaunch"),technologies:["E-commerce","Payments"],url:"",repo:""},
   {id:"p3",title:"Care Plan — $39/month",description:"Updates, backups, small content changes and a monthly performance report.",image:img("careplan"),technologies:["Maintenance","Support"],url:"",repo:""},
  ],
 }),
 "job-seeker":base({
  name:"Ethan Wright",title:"Operations Analyst",slug:"ethan-wright",
  intro:"Operations analyst who turns messy spreadsheets into decisions — 4 years in logistics and retail operations.",
  about:"I specialise in inventory and fulfilment analytics: forecasting demand, spotting shrinkage early, and building the dashboards managers actually open. Currently looking for my next operations or business-analyst role.",
  email:"ethan@example.com",location:"Manchester, UK",availability:"Open to full-time roles",
  skills:["Excel","SQL","Power BI","Forecasting","Process Mapping","Stakeholder Reporting"],
  education:[{id:"e1",institution:"University of Manchester",degree:"BSc Business Management",start:"2017",end:"2020",description:"2:1. Dissertation on demand forecasting for seasonal retail."}],
  experience:[
   {id:"x1",title:"Operations Analyst",company:"Northgate Retail Group",start:"2022",end:"Present",description:"Built the weekly stock-health dashboard used by 120 stores; reduced out-of-stock lines by 14%."},
   {id:"x2",title:"Supply Chain Assistant",company:"Fastlane Logistics",start:"2020",end:"2022",description:"Tracked inbound shipments and supplier lead times; automated the daily exception report."},
  ],
  projects:[
   {id:"p1",title:"Stock-Health Dashboard",description:"Power BI dashboard flagging slow, stuck and at-risk stock across 120 stores every Monday morning.",image:img("stockdash"),technologies:["Power BI","SQL"],url:"",repo:""},
   {id:"p2",title:"Seasonal Demand Forecast",description:"Forecast model for Christmas lines that cut leftover seasonal stock by a fifth.",image:img("demandfc"),technologies:["Excel","Forecasting"],url:"",repo:""},
   {id:"p3",title:"Returns Root-Cause Study",description:"Analysed 30k returns to find the three product pages causing most of them.",image:img("returnsstudy"),technologies:["SQL","Reporting"],url:"",repo:""},
  ],
 }),
};

/** Demo portfolio for a template: its mapped persona in that template. */
export function demoForTemplate(id:TemplateId):PortfolioData{
  const meta=templateMeta(id);
  const persona=PERSONAS[meta.persona]??SAMPLE;
  return {...structuredClone(persona),template:meta.id,published:true};
}
