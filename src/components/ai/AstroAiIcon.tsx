/* Astro AI brand mark: four-point sparkle star with an orbital ring.
   Custom inline SVG (no third-party AI logos), currentColor so it matches
   light/dark themes and surrounding button colours. */
export default function AstroAiIcon({size=16,className=""}:{size?:number;className?:string}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
    className={className} role="img">
    <path d="M12 2.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5C11.3 12.9 9.1 10.7 4.5 10 9.1 9.3 11.3 7.1 12 2.5Z"
      fill="currentColor"/>
    <ellipse cx="12" cy="12" rx="10.2" ry="4.1" transform="rotate(-24 12 12)"
      stroke="currentColor" strokeWidth="1.3" opacity="0.55"/>
    <circle cx="20.6" cy="6.4" r="1.35" fill="currentColor"/>
  </svg>;
}
