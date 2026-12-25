import {describe,expect,it} from "vitest";
import {bucketByDay,canChangeRole,canSuspend,conversionRate,entitlement,
 isActiveUser,isAdmin,isSuspended,paginate} from "./logic";
import {DEFAULT_FLAGS,DEFAULT_SETTINGS,mergeSettings,validateSettings} from "../platform";

describe("admin authorization logic",()=>{
 it("only role=admin is admin",()=>{
   expect(isAdmin("admin")).toBe(true);
   expect(isAdmin("user")).toBe(false);
   expect(isAdmin(null)).toBe(false);
   expect(isAdmin(undefined)).toBe(false);
 });
 it("non-admins cannot change roles",()=>{
   expect(canChangeRole({actorRole:"user",targetRole:"user",newRole:"admin",adminCount:2}).ok).toBe(false);
 });
 it("last admin cannot be demoted",()=>{
   const r=canChangeRole({actorRole:"admin",targetRole:"admin",newRole:"user",adminCount:1});
   expect(r.ok).toBe(false);
   if(!r.ok)expect(r.error).toMatch(/last admin/i);
 });
 it("admin can be demoted when another admin remains",()=>{
   expect(canChangeRole({actorRole:"admin",targetRole:"admin",newRole:"user",adminCount:2}).ok).toBe(true);
 });
 it("admin can promote a user",()=>{
   expect(canChangeRole({actorRole:"admin",targetRole:"user",newRole:"admin",adminCount:1}).ok).toBe(true);
 });
 it("admins cannot suspend themselves; others can be suspended",()=>{
   expect(canSuspend({actorId:"a",targetId:"a",actorRole:"admin"}).ok).toBe(false);
   expect(canSuspend({actorId:"a",targetId:"b",actorRole:"admin"}).ok).toBe(true);
   expect(canSuspend({actorId:"a",targetId:"b",actorRole:"user"}).ok).toBe(false);
 });
 it("suspension helper",()=>{
   expect(isSuspended("suspended")).toBe(true);
   expect(isSuspended("active")).toBe(false);
   expect(isSuspended(null)).toBe(false);
 });
});

describe("entitlements",()=>{
 const now=new Date("2026-12-25T00:00:00Z");
 it("free stays free",()=>{
   expect(entitlement("free",null,now)).toMatchObject({plan:"free",active:false});
 });
 it("pro without expiry is active premium",()=>{
   expect(entitlement("pro",null,now)).toMatchObject({plan:"pro",active:true});
 });
 it("pro with future expiry is active",()=>{
   expect(entitlement("pro","2027-01-25T00:00:00Z",now).active).toBe(true);
 });
 it("expired pro falls back to free",()=>{
   const e=entitlement("pro","2026-12-01T00:00:00Z",now);
   expect(e.plan).toBe("free");expect(e.active).toBe(false);
   expect(e.label).toMatch(/expired/i);
 });
});

describe("activity + aggregation",()=>{
 const now=new Date("2026-12-25T12:00:00Z");
 it("active = seen or edited within 30 days",()=>{
   expect(isActiveUser("2026-12-20T00:00:00Z",null,now)).toBe(true);
   expect(isActiveUser(null,"2026-12-01T00:00:00Z",now)).toBe(true);
   expect(isActiveUser("2026-10-01T00:00:00Z","2026-10-02T00:00:00Z",now)).toBe(false);
   expect(isActiveUser(null,null,now)).toBe(false);
 });
 it("buckets timestamps per day with zero fill",()=>{
   const pts=bucketByDay(["2026-12-25T01:00:00Z","2026-12-25T09:00:00Z","2026-12-23T09:00:00Z"],3,now);
   expect(pts).toHaveLength(3);
   expect(pts[2].count).toBe(2);
   expect(pts[0].count).toBe(1);
 });
 it("paginate clamps page and slices",()=>{
   const rows=Array.from({length:25},(_,i)=>i);
   const p=paginate(rows,3,10);
   expect(p.items).toEqual([20,21,22,23,24]);
   expect(p.total).toBe(25);
 });
 it("conversion needs enough previews",()=>{
   expect(conversionRate(5,2)).toBeNull();
   expect(conversionRate(100,25)).toBe(25);
   expect(conversionRate(0,0)).toBeNull();
 });
});

describe("platform settings",()=>{
 it("defaults: registration on, maintenance off, unfinished flags off",()=>{
   expect(DEFAULT_SETTINGS.platform.registration_enabled).toBe(true);
   expect(DEFAULT_SETTINGS.platform.maintenance_mode).toBe(false);
   expect(DEFAULT_FLAGS.custom_domains).toBe(false);
   expect(DEFAULT_FLAGS.portfolio_reporting).toBe(true);
 });
 it("merge keeps defaults for missing keys",()=>{
   const m=mergeSettings([{key:"announcement",value:{text:"Hi",visible:true}}]);
   expect(m.announcement.text).toBe("Hi");
   expect(m.general.name).toBe(DEFAULT_SETTINGS.general.name);
 });
 it("validation rejects unsafe values",()=>{
   expect(validateSettings("general",{name:"",description:"",contact_email:""})).toBeTruthy();
   expect(validateSettings("general",{name:"X",description:"",contact_email:"not-an-email"})).toBeTruthy();
   expect(validateSettings("branding",{logo_url:"javascript:alert(1)",favicon_url:"",accent:""})).toBeTruthy();
   expect(validateSettings("branding",{logo_url:"https://example.com/l.png",favicon_url:"",accent:"#7C3AED"})).toBeNull();
   expect(validateSettings("announcement",{text:"x".repeat(301),visible:true})).toBeTruthy();
   expect(validateSettings("plans",{pro_price_pkr:-5,free_features:[],pro_features:[]})).toBeTruthy();
   expect(validateSettings("platform",{registration_enabled:true,maintenance_mode:true,maintenance_message:"",default_theme:"system"})).toBeTruthy();
 });
});
