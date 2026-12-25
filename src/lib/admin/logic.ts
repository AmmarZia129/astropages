import type {Plan} from "@/types";
/* Pure authorization / entitlement / aggregation logic for the admin panel.
   The database enforces the same rules again (RLS + RPC guards); these
   helpers drive UI state and are unit-tested. */

export type Role="user"|"admin";
export type AccountStatus="active"|"suspended";

export function isAdmin(role:Role|null|undefined){return role==="admin"}

/** Guard for role changes: never remove the last admin. */
export function canChangeRole(args:{actorRole:Role;targetRole:Role;newRole:Role;adminCount:number}):
  {ok:true}|{ok:false;error:string}{
  if(args.actorRole!=="admin")return{ok:false,error:"Admin access required"};
  if(args.targetRole==="admin"&&args.newRole==="user"&&args.adminCount<=1)
    return{ok:false,error:"Cannot remove the last admin"};
  return{ok:true};
}
/** Guard for suspension: admins cannot suspend themselves. */
export function canSuspend(args:{actorId:string;targetId:string;actorRole:Role}):
  {ok:true}|{ok:false;error:string}{
  if(args.actorRole!=="admin")return{ok:false,error:"Admin access required"};
  if(args.actorId===args.targetId)return{ok:false,error:"You cannot suspend your own account"};
  return{ok:true};
}
export function isSuspended(status:AccountStatus|null|undefined){return status==="suspended"}

/** Effective entitlement: Pro only while unexpired. */
export function entitlement(plan:Plan,expiresAt:string|null|undefined,now=new Date()):
  {plan:Plan;active:boolean;label:string}{
  if(plan!=="pro")return{plan:"free",active:false,label:"Free"};
  if(expiresAt&&new Date(expiresAt)<=now)return{plan:"free",active:false,label:"Premium (expired)"};
  return{plan:"pro",active:true,label:expiresAt?`Premium until ${new Date(expiresAt).toLocaleDateString()}`:"Premium"};
}
/** Active user definition (also used by admin_stats SQL):
 *  signed in or edited a portfolio within the last 30 days. */
export function isActiveUser(lastActiveAt:string|null|undefined,portfolioUpdatedAt:string|null|undefined,now=new Date()){
  const cutoff=now.getTime()-30*24*60*60*1000;
  return [lastActiveAt,portfolioUpdatedAt].some(v=>!!v&&new Date(v).getTime()>cutoff);
}
export interface DayPoint{day:string;count:number}
/** Bucket ISO timestamps into per-day counts for the last N days (or all). */
export function bucketByDay(timestamps:string[],days:number|null,now=new Date()):DayPoint[]{
  const counts=new Map<string,number>();
  for(const t of timestamps){
    const d=new Date(t);if(Number.isNaN(d.getTime()))continue;
    const key=d.toISOString().slice(0,10);
    counts.set(key,(counts.get(key)??0)+1);
  }
  if(days===null){
    return [...counts.entries()].sort(([a],[b])=>a<b?-1:1).map(([day,count])=>({day,count}));
  }
  const out:DayPoint[]=[];
  for(let i=days-1;i>=0;i--){
    const d=new Date(now);d.setDate(d.getDate()-i);
    const key=d.toISOString().slice(0,10);
    out.push({day:key,count:counts.get(key)??0});
  }
  return out;
}
export function paginate<T>(items:T[],page:number,perPage:number){
  const total=items.length;
  const pages=Math.max(1,Math.ceil(total/perPage));
  const p=Math.min(Math.max(1,page),pages);
  return{items:items.slice((p-1)*perPage,p*perPage),page:p,pages,total};
}
/** Preview -> selection conversion; null when there is not enough data. */
export function conversionRate(previews:number,selections:number):number|null{
  if(previews<10)return null;
  return Math.round((selections/previews)*1000)/10;
}
