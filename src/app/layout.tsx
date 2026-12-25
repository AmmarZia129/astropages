import "./globals.css";
import type {Metadata} from "next";
import {AppProvider} from "@/lib/store";
import {ToastProvider} from "@/components/ui/ui";
export const metadata:Metadata={title:"AstroPages — Your portfolio. Your identity.",description:"Create, customize and publish your professional portfolio in minutes. No coding required."};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en"><body><AppProvider><ToastProvider>{children}</ToastProvider></AppProvider></body></html>;
}
