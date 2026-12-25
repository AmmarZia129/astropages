"use client";
import React,{useEffect,useRef,useState} from "react";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {LayoutDashboard,BarChart3,Users,FolderGit2,LayoutTemplate,CreditCard,FileText,Settings,ScrollText,
 Flag,MessageSquareWarning,Sparkles,Globe2,ChevronsLeft,ChevronsRight,Menu,X,Search,LogOut,ArrowLeft,ShieldCheck,Loader2} from "lucide-react";
import {useApp} from "@/lib/store";
import {Logo,useToast} from "@/components/ui/ui";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {adminSearch,demoMode} from "@/lib/admin/data";

const GROUPS:{label:string;items:{href:string;label:string;Icon:any}[]}[]=[
 {label:"Overview",items:[
   {href:"/admin",label:"Dashboard",Icon:LayoutDashboard},
   {href:"/admin/analytics",label:"Analytics",Icon:BarChart3}]},
 {label:"Management",items:[
   {href:"/admin/users",label:"Users",Icon:Users},
   {href:"/admin/portfolios",label:"Portfolios",Icon:FolderGit2},
   {href:"/admin/templates",label:"Templates",Icon:LayoutTemplate},
   {href:"/admin/subscriptions",label:"Subscriptions",Icon:CreditCard},
   {href:"/admin/reports",label:"Reports",Icon:Flag},
   {href:"/admin/feedback",label:"Feedback",Icon:MessageSquareWarning},
   {href:"/admin/ai",label:"Astro AI Management",Icon:Sparkles},
   {href:"/admin/regional",label:"Regional Management",Icon:Globe2}]},
 {label:"Platform",items:[
   {href:"/admin/content",label:"Content",Icon:FileText},
   {href:"/admin/settings",label:"Settings",Icon:Settings},
   {href:"/admin/activity",label:"Activity Log",Icon:ScrollText}]},
];
const TITLES:Record<string,string>={ "/admin":"Dashboard","/admin/analytics":"Analytics","/admin/users":"Users",
 "/admin/portfolios":"Portfolios","/admin/templates":"Templates","/admin/subscriptions":"Subscriptions",
 "/admin/reports":"Reports","/admin/feedback":"Feedback","/admin/content":"Content",
 "/admin/settings":"Settings","/admin/activity":"Activity Log","/admin/ai":"Astro AI Management","/admin/regional":"Regional Management"};

function CommandPalette({open,onClose}:{open:boolean;onClose:()=>void}){
 const router=useRouter();
 const [q,setQ]=useState("");const [results,setResults]=useState<any>(null);const [busy,setBusy]=useState(false);
 const inputRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(open){setQ("");setResults(null);setTimeout(()=>inputRef.current?.focus(),30)}},[open]);
 useEffect(()=>{
   if(!open||q.trim().length<2){setResults(null);return}
   const t=setTimeout(async()=>{
     setBusy(true);
     try{setResults(await adminSearch(q.trim()))}catch{setResults(null)}
     setBusy(false);
   },250);
   return()=>clearTimeout(t);
 },[q,open]);
 if(!open)return null;
 const go=(href:string)=>{onClose();router.push(href)};
 const nav=GROUPS.flatMap(g=>g.items).filter(i=>i.label.toLowerCase().includes(q.toLowerCase()));
 return <div className="ui-overlay fixed inset-0 z-[130] bg-black/60 p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Admin search"
   onClick={onClose}>
   <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card shadow-card2 overflow-hidden" onClick={e=>e.stopPropagation()}>
     <div className="flex items-center gap-3 border-b border-border px-4">
       <Search size={18} className="text-muted-foreground"/>
       <input ref={inputRef} value={q} onChange={e=>setQ(e.target.value)}
         onKeyDown={e=>{if(e.key==="Escape")onClose()}}
         placeholder="Search users, portfolios, templates…"
         aria-label="Search users, portfolios and templates"
         className="w-full py-3.5 bg-transparent outline-none text-sm"/>
       {busy&&<Loader2 size={16} className="animate-spin text-muted-foreground"/>}
       <kbd className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5">esc</kbd>
     </div>
     <div className="max-h-[55vh] overflow-y-auto p-2">
       {nav.length>0&&<div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Go to</div>}
       {nav.map(i=><button key={i.href} type="button" onClick={()=>go(i.href)}
         className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left hover:bg-muted">
         <i.Icon size={16} className="text-accent"/>{i.label}</button>)}
       {results?.users?.length>0&&<div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Users</div>}
       {results?.users?.map((u:any)=><button key={u.id} type="button" onClick={()=>go(`/admin/users?q=${encodeURIComponent(u.email)}`)}
         className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left hover:bg-muted">
         <Users size={16} className="text-accent"/><span className="truncate">{u.name||u.email}
         <span className="text-muted-foreground"> · {u.email} · {u.plan}</span></span></button>)}
       {results?.portfolios?.length>0&&<div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Portfolios</div>}
       {results?.portfolios?.map((p:any)=><button key={p.user_id} type="button" onClick={()=>go(`/admin/portfolios?q=${encodeURIComponent(p.slug||"")}`)}
         className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left hover:bg-muted">
         <FolderGit2 size={16} className="text-accent"/><span className="truncate">/p/{p.slug}
         <span className="text-muted-foreground"> · {p.template}{p.published?" · published":" · draft"}</span></span></button>)}
       {results?.templates?.length>0&&<div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Templates</div>}
       {results?.templates?.map((t:any)=><button key={t.id} type="button" onClick={()=>go(`/admin/templates?q=${encodeURIComponent(t.name)}`)}
         className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left hover:bg-muted">
         <LayoutTemplate size={16} className="text-accent"/><span className="truncate">{t.name}
         <span className="text-muted-foreground"> · {t.category} · {t.plan}</span></span></button>)}
       {q.trim().length>=2&&!busy&&results&&!results.users?.length&&!results.portfolios?.length&&!results.templates?.length&&
         <p className="px-3 py-4 text-sm text-muted-foreground">No matches for “{q}”.</p>}
     </div>
   </div>
 </div>;
}

export default function AdminShell({children}:{children:React.ReactNode}){
 const {ready,user,role,signOut,data}=useApp();
 const pathname=usePathname()??"/admin";
 const router=useRouter();
 const toast=useToast();
 const [collapsed,setCollapsed]=useState(false);
 const [drawer,setDrawer]=useState(false);
 const [palette,setPalette]=useState(false);
 const [profileOpen,setProfileOpen]=useState(false);
 const [headerQ,setHeaderQ]=useState("");
 useEffect(()=>{setDrawer(false);setProfileOpen(false)},[pathname]);
 useEffect(()=>{
   const onKey=(e:KeyboardEvent)=>{
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setPalette(true)}
   };
   window.addEventListener("keydown",onKey);
   return()=>window.removeEventListener("keydown",onKey);
 },[]);
 if(!ready)return <main className="min-h-screen grid place-items-center bg-background">
   <div className="text-center"><Loader2 className="animate-spin text-accent mx-auto" size={28}/>
   <p className="text-sm text-muted-foreground mt-3">Loading admin panel…</p></div></main>;
 if(!user)return <main className="min-h-screen grid place-items-center bg-background px-5">
   <div className="max-w-md text-center">
     <ShieldCheck className="mx-auto text-accent" size={40}/>
     <h1 className="font-display font-extrabold text-2xl mt-4">Sign in required</h1>
     <p className="text-muted-foreground mt-2">Sign in with an admin account to open the admin panel.</p>
     <Link href={`/login?next=${encodeURIComponent(pathname)}`}
       className="mt-6 inline-block rounded-xl bg-gradient-to-r from-accent to-violet2 px-5 py-2.5 font-semibold text-white">Go to login</Link>
   </div></main>;
 if(role!=="admin")return <main className="min-h-screen grid place-items-center bg-background px-5">
   <div className="max-w-md text-center">
     <ShieldCheck className="mx-auto text-red-500" size={40}/>
     <h1 className="font-display font-extrabold text-2xl mt-4">Access denied</h1>
     <p className="text-muted-foreground mt-2">This area is for admins only. Your account ({user.email}) does not have the admin role.</p>
     <Link href="/dashboard" className="mt-6 inline-block rounded-xl border border-border px-5 py-2.5 font-semibold hover:bg-muted">
       Return to User Dashboard</Link>
   </div></main>;
 const title=TITLES[pathname]??"Admin";
 const initials=(data.name||user.name||user.email).split(/\s+/).map(w=>w[0]).filter(Boolean).slice(0,2).join("").toUpperCase()||"A";
 const nav=(mini:boolean)=>(
   <nav aria-label="Admin" className="space-y-6">
     {GROUPS.map(g=><div key={g.label}>
       {!mini&&<p className="px-3 text-[11px] font-bold uppercase tracking-[.2em] text-muted-foreground mb-2">{g.label}</p>}
       <div className="space-y-1">
         {g.items.map(({href,label,Icon})=>{
           const active=href==="/admin"?pathname==="/admin":pathname.startsWith(href);
           return <Link key={href} href={href} title={mini?label:undefined} aria-current={active?"page":undefined}
             className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${mini?"justify-center px-0":""} ${
               active?"bg-gradient-to-r from-accent/20 to-violet2/20 border border-accent/30":"text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent"}`}>
             <Icon size={18} className={active?"text-accent shrink-0":"shrink-0"}/>
             {!mini&&<span className="truncate">{label}</span>}</Link>;
         })}
       </div>
     </div>)}
   </nav>);
 const bottom=(mini:boolean)=>(
   <div className="border-t border-border p-4 space-y-3">
     <div className={`flex items-center gap-3 ${mini?"justify-center":""}`}>
       <span className="grid place-items-center w-10 h-10 rounded-full bg-gradient-to-br from-accent to-violet2 font-display font-bold text-sm text-white shrink-0">{initials}</span>
       {!mini&&<div className="min-w-0 flex-1">
         <p className="text-sm font-semibold truncate">{data.name||user.name||"Admin"}</p>
         <p className="text-xs text-muted-foreground truncate">{user.email} · Admin</p></div>}
     </div>
     {!mini&&<ThemeToggle compact/>}
     <Link href="/dashboard" title={mini?"Return to User Dashboard":undefined}
       className={`flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted ${mini?"justify-center px-0":""}`}>
       <ArrowLeft size={16}/>{!mini&&"Return to User Dashboard"}</Link>
     <button type="button" title={mini?"Sign out":undefined}
       onClick={async()=>{await signOut();toast("Signed out.");router.push("/login")}}
       className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${mini?"justify-center px-0":""}`}>
       <LogOut size={16}/>{!mini&&"Sign out"}</button>
   </div>);
 return <div className="min-h-screen bg-background text-foreground">
   <aside className={`fixed inset-y-0 left-0 z-40 hidden lg:flex flex-col border-r border-border bg-surface/90 backdrop-blur transition-all duration-300 ${collapsed?"w-20":"w-72"}`}>
     <div className={`flex items-center h-16 px-5 border-b border-border ${collapsed?"justify-center px-0":"justify-between"}`}>
       {!collapsed&&<Logo/>}
       <button type="button" onClick={()=>setCollapsed(c=>!c)}
         className="p-2 rounded-lg text-muted-foreground hover:bg-muted" aria-label={collapsed?"Expand sidebar":"Collapse sidebar"}>
         {collapsed?<ChevronsRight size={18}/>:<ChevronsLeft size={18}/>}</button>
     </div>
     <div className="flex-1 overflow-y-auto p-4">{nav(collapsed)}</div>
     {bottom(collapsed)}
   </aside>
   {drawer&&<div className="fixed inset-0 z-50 lg:hidden">
     <button type="button" aria-label="Close menu" className="ui-overlay absolute inset-0 bg-black/70" onClick={()=>setDrawer(false)}/>
     <aside className="ui-drawer absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface border-r border-border flex flex-col">
       <div className="flex items-center justify-between h-16 px-5 border-b border-border">
         <Logo/>
         <button type="button" onClick={()=>setDrawer(false)} className="p-2 rounded-lg text-muted-foreground hover:bg-muted" aria-label="Close menu"><X size={19}/></button>
       </div>
       <div className="flex-1 overflow-y-auto p-4">{nav(false)}</div>
       {bottom(false)}
     </aside>
   </div>}
   <div className={`transition-all duration-300 ${collapsed?"lg:pl-20":"lg:pl-72"}`}>
     <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
       <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 h-16 max-w-7xl mx-auto">
         <button type="button" onClick={()=>setDrawer(true)} className="lg:hidden p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-muted" aria-label="Open menu"><Menu size={20}/></button>
         <div className="min-w-0">
           <p className="text-[11px] text-muted-foreground leading-tight">Admin{pathname!=="/admin"?` / ${title}`:""}</p>
           <h1 className="font-display font-bold text-lg leading-tight truncate">{title}</h1>
         </div>
         <span className="flex-1"/>
         <form className="relative hidden md:block" role="search"
           onSubmit={e=>{e.preventDefault();if(headerQ.trim())router.push(`/admin/users?q=${encodeURIComponent(headerQ.trim())}`)}}>
           <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/>
           <input value={headerQ} onChange={e=>setHeaderQ(e.target.value)} placeholder="Search users… (Ctrl+K for all)"
             aria-label="Search users"
             className="w-56 rounded-full border border-border bg-card pl-9 pr-3 py-2 text-sm outline-none focus:border-accent/70"/>
         </form>
         <button type="button" onClick={()=>setPalette(true)} aria-label="Open command palette"
           className="md:hidden p-2 rounded-lg text-muted-foreground hover:bg-muted"><Search size={19}/></button>
         <span className="hidden sm:block"><ThemeToggle compact/></span>
         <div className="relative shrink-0">
           <button type="button" onClick={()=>setProfileOpen(o=>!o)} aria-haspopup="menu" aria-expanded={profileOpen} aria-label="Admin profile menu"
             className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-accent to-violet2 font-display font-bold text-xs text-white">{initials}</button>
           {profileOpen&&<div role="menu" aria-label="Admin profile" className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-border bg-card p-2 shadow-card2">
             <div className="px-3 py-2.5 border-b border-border mb-1">
               <p className="text-sm font-semibold truncate">{data.name||user.name||"Admin"}</p>
               <p className="text-xs text-muted-foreground truncate">{user.email} · Admin</p>
             </div>
             <Link href="/dashboard" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
               <ArrowLeft size={16}/>Return to User Dashboard</Link>
             <Link href="/dashboard/settings" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
               <Settings size={16}/>Account settings</Link>
             <button type="button" role="menuitem" onClick={async()=>{await signOut();router.push("/login")}}
               className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted text-left">
               <LogOut size={16}/>Sign out</button>
           </div>}
         </div>
       </div>
     </header>
     {demoMode&&<div className="border-b border-amber-400/25 bg-amber-400/10">
       <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 text-xs sm:text-sm text-amber-700 dark:text-amber-300">
         <strong>Demo mode</strong> — Supabase is not connected, so this panel shows a fictional local dataset. Connect Supabase for real data.
       </p></div>}
     <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
   </div>
   <CommandPalette open={palette} onClose={()=>setPalette(false)}/>
 </div>;
}
