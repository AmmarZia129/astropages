/* Platform settings + feature flags shared by landing, auth, dashboard, admin.
   Values persist in Supabase platform_settings / feature_flags (migration
   0003/0004); defaults below mirror the seed rows and are used in demo mode
   or before the settings load. Only non-sensitive values live here. */
export interface PlatformSettings{
  general:{name:string;description:string;contact_email:string};
  announcement:{text:string;visible:boolean};
  branding:{logo_url:string;favicon_url:string;accent:string};
  plans:{pro_price_usd:number;free_features:string[];pro_features:string[]};
  platform:{registration_enabled:boolean;maintenance_mode:boolean;maintenance_message:string;default_theme:"light"|"dark"|"system"};
  showcase:{featured_portfolios_enabled:boolean;featured_templates_enabled:boolean};
  regional:{detection_enabled:boolean;fallback_country:string;seasonal_enabled:boolean};
}
export const DEFAULT_SETTINGS:PlatformSettings={
  general:{name:"AstroPages",description:"Create, customize and publish your professional portfolio in minutes. No coding required.",contact_email:""},
  announcement:{text:"",visible:false},
  branding:{logo_url:"",favicon_url:"",accent:""},
  plans:{pro_price_usd:3,
    free_features:["5 free templates, light & dark","No-code editor with real-time preview","Publish to a public AstroPages link"],
    pro_features:["All 7 premium templates","Remove AstroPages branding","Custom colours and section ordering"]},
  platform:{registration_enabled:true,maintenance_mode:false,
    maintenance_message:"AstroPages is briefly down for maintenance. Please check back soon.",default_theme:"system"},
  showcase:{featured_portfolios_enabled:true,featured_templates_enabled:true},
  regional:{detection_enabled:true,fallback_country:"",seasonal_enabled:true},
};
export type FeatureFlagKey="portfolio_reporting"|"user_feedback"|"featured_showcase"|"template_gallery"|"custom_domains"|"contact_form"|"portfolio_analytics"|"resume_builder"|"version_history";
export const DEFAULT_FLAGS:Record<FeatureFlagKey,boolean>={
  portfolio_reporting:true,user_feedback:true,featured_showcase:true,
  template_gallery:true,custom_domains:false,contact_form:true,portfolio_analytics:true,resume_builder:true,version_history:true,
};
export const FLAG_DESCRIPTIONS:Record<FeatureFlagKey,string>={
  portfolio_reporting:"Report Portfolio action on public portfolio pages",
  user_feedback:"Feedback form in the user dashboard",
  featured_showcase:"Featured portfolios/templates showcase on the landing page",
  template_gallery:"Public template gallery page",
  custom_domains:"Custom domains (not implemented yet — keep off)",
  contact_form:"Contact form on published portfolios + private inbox",
  portfolio_analytics:"Owner portfolio analytics dashboard",
  resume_builder:"Résumé / CV builder",
  version_history:"Portfolio version history and restore",
};
export function mergeSettings(rows:{key:string;value:any}[]|null|undefined):PlatformSettings{
  const out=structuredClone(DEFAULT_SETTINGS);
  for(const r of rows??[]){
    if(r.key in out&&(out as any)[r.key]&&typeof r.value==="object"&&r.value)
      (out as any)[r.key]={...(out as any)[r.key],...r.value};
    /* Legacy rows stored pro_price_pkr; pricing is USD now, so an old row
       without pro_price_usd falls back to the $3 default instead of showing
       a rupee amount as dollars. */
    if(r.key==="plans"&&r.value&&typeof r.value==="object"&&!("pro_price_usd" in r.value))
      out.plans.pro_price_usd=DEFAULT_SETTINGS.plans.pro_price_usd;
  }
  return out;
}
const HEX=/^#[0-9a-fA-F]{6}$/;
export function validateSettings(key:keyof PlatformSettings,value:any):string|null{
  if(!value||typeof value!=="object")return "Invalid settings value.";
  if(key==="general"){
    if(!String(value.name??"").trim())return "Platform name is required.";
    if(value.contact_email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contact_email))return "Contact email looks invalid.";
  }
  if(key==="announcement"&&String(value.text??"").length>300)return "Announcement must be 300 characters or fewer.";
  if(key==="branding"){
    for(const f of ["logo_url","favicon_url"]){
      const u=String(value[f]??"");
      if(u&&!/^https:\/\//.test(u))return "Branding image URLs must start with https://";
    }
    if(value.accent&&!HEX.test(value.accent))return "Accent must be a hex colour like #7C3AED.";
  }
  if(key==="plans"){
    const price=Number(value.pro_price_usd);
    if(!Number.isFinite(price)||price<0||price>10000)return "Pro price must be between $0 and $10,000 USD.";
  }
  if(key==="regional"){
    const fb=String(value.fallback_country??"");
    if(fb&&!/^[A-Z]{2}$/.test(fb))return "Fallback country must be an ISO country code like PK.";
  }
  if(key==="platform"&&value.maintenance_mode&&!String(value.maintenance_message??"").trim())
    return "Add a maintenance message before enabling maintenance mode.";
  return null;
}

/* "$3" / "$3.50" — USD everywhere, admin-editable via platform settings. */
export function formatUsd(n:number):string{
  return "$"+(Number.isInteger(n)?n.toLocaleString("en-US"):n.toFixed(2));
}
