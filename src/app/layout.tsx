import "./globals.css";
import type {Metadata} from "next";
import {ThemeProvider} from "next-themes";
import {AppProvider} from "@/lib/store";
import {ToastProvider} from "@/components/ui/ui";
import LocationConsent from "@/components/regional/LocationConsent";
import GlobalSeasonalEffects from "@/components/regional/GlobalSeasonalEffects";
export const metadata:Metadata={title:"AstroPages — Your portfolio. Your identity.",description:"Create, customize and publish your professional portfolio in minutes. No coding required."};
export default function RootLayout({children}:{children:React.ReactNode}){
 /* next-themes injects a blocking script that applies the saved/system
    theme before first paint (no flicker); suppressHydrationWarning covers
    the class it sets on <html>. Default for new visitors: system. */
 return <html lang="en" suppressHydrationWarning><body>
   <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="astropages:theme">
     <AppProvider><ToastProvider>{children}<GlobalSeasonalEffects /><LocationConsent /></ToastProvider></AppProvider>
   </ThemeProvider>
 </body></html>;
}
