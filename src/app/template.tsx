"use client";
import React from "react";
import {usePathname} from "next/navigation";
/* Subtle client route transition: fade-in keyed by pathname.
   No loading screen, no layout shift, back/forward intact. */
export default function Template({children}:{children:React.ReactNode}){
 const pathname=usePathname();
 return <div key={pathname} className="ui-page">{children}</div>;
}
