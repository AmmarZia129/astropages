"use client";
import React from "react";
import Link from "next/link";
import {Wrench} from "lucide-react";
import {useApp} from "@/lib/store";
import {Logo} from "@/components/ui/ui";
export default function MaintenancePage(){
 const {settings}=useApp();
 return <main className="min-h-screen grid place-items-center bg-background px-5 text-foreground">
   <div className="max-w-md text-center">
     <div className="flex justify-center"><Logo/></div>
     <span className="mx-auto mt-12 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
       <Wrench size={30}/></span>
     <h1 className="mt-6 font-display text-3xl font-extrabold">Down for maintenance</h1>
     <p className="mt-3 leading-relaxed text-muted-foreground">{settings.platform.maintenance_message}</p>
     <p className="mt-6 text-sm text-muted-foreground">Admin? <Link href="/login?next=/admin" className="font-semibold text-accent hover:underline">Sign in</Link> — admins bypass maintenance mode.</p>
   </div>
 </main>;
}
