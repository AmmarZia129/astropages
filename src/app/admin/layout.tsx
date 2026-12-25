import {redirect} from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import {serverClient,supabaseConfigured} from "@/lib/supabase/server";

/* Server-verified admin gate (production): unauthenticated -> login,
   signed-in non-admin -> access-denied screen rendered by AdminShell
   (role comes from the client store, which reads the same profile row;
   every data read/write is additionally enforced by RLS + RPC checks).
   Demo mode has no server session, so the client guard in AdminShell applies. */
export default async function AdminLayout({children}:{children:React.ReactNode}){
 if(supabaseConfigured){
   const sb=await serverClient();
   const {data:{user}}=sb?await sb.auth.getUser():{data:{user:null}};
   if(!user)redirect("/login?next=/admin");
 }
 return <AdminShell>{children}</AdminShell>;
}
