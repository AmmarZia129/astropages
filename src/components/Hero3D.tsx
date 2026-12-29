"use client";
import React,{useEffect,useRef,useState} from "react";
/** Lazy Three.js fan of thin glass template cards. Text renders first;
    this mounts after idle, caps DPR at 2, stops offscreen, and falls
    back to a still CSS fan without WebGL / with reduced motion. */
const CARDS=[["Cyber Neon","#0e7490"],["Astro Minimal","#475569"],["Bento Grid","#0e7490"],["Creative Studio","#64748b"],["Executive","#334155"]];
function Fallback(){return <div aria-hidden className="relative mx-auto h-[320px] max-w-[520px] sm:h-[420px]">{CARDS.map(([n,c],i)=><div key={n} className="absolute left-1/2 top-8 h-64 w-44 rounded-2xl border border-border bg-card/80 p-4 shadow-xl backdrop-blur sm:h-80 sm:w-52" style={{transform:`translateX(-50%) rotate(${(i-2)*10}deg) translateY(${Math.abs(i-2)*18}px)`,transformOrigin:"50% 120%"}}><div className="h-2 w-16 rounded" style={{background:c}}/><p className="mt-4 font-display font-bold text-mist">{n}</p><div className="mt-6 space-y-2">{[90,70,80].map(w=><div key={w} className="h-2 rounded bg-muted" style={{width:w+"%"}}/>)}</div></div>)}</div>}
export default function Hero3D(){
 const ref=useRef<HTMLDivElement>(null); const [fallback,setFallback]=useState(false);
 useEffect(()=>{
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setFallback(true);return}
  let dead=false,raf=0,renderer:any,observer:IntersectionObserver|undefined;
  const start=async()=>{
   try{
    const THREE=await import("three"); if(dead||!ref.current)return;
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    const el=ref.current, w=el.clientWidth||520,h=el.clientHeight||420;
    renderer.setSize(w,h); el.appendChild(renderer.domElement);
    const scene=new THREE.Scene(); const cam=new THREE.PerspectiveCamera(38,w/h,.1,100); cam.position.set(0,0,11);
    scene.add(new THREE.AmbientLight(0xffffff,.9));
    const key=new THREE.DirectionalLight(0xffffff,2.2); key.position.set(4,6,6); scene.add(key);
    const rim=new THREE.DirectionalLight(0x67e8f9,1.4); rim.position.set(-6,2,-4); scene.add(rim);
    const group=new THREE.Group(); scene.add(group);
    CARDS.forEach(([name,color],i)=>{
      const cv=document.createElement("canvas"); cv.width=256; cv.height=384; const x=cv.getContext("2d")!;
      x.fillStyle="rgba(255,255,255,.92)"; x.fillRect(0,0,256,384);
      x.fillStyle=color; x.fillRect(24,28,72,10);
      x.fillStyle="#172033"; x.font="700 26px Inter, sans-serif";
      name.split(" ").forEach((word,j)=>x.fillText(word,24,86+j*32));
      x.fillStyle="#cbd5e1"; [180,150,165,120].forEach((ww,j)=>x.fillRect(24,170+j*34,ww,12));
      x.fillStyle=color; x.beginPath(); x.arc(52,330,22,0,7); x.fill();
      const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
      const geo=new THREE.BoxGeometry(2.1,3.15,.07);
      const glass=new THREE.MeshPhysicalMaterial({map:tex,transparent:true,opacity:.94,roughness:.18,metalness:.05,clearcoat:.7,clearcoatRoughness:.25});
      const edge=new THREE.MeshPhysicalMaterial({color:0xe2e8f0,transparent:true,opacity:.65,roughness:.1,clearcoat:1});
      const mesh=new THREE.Mesh(geo,[edge,edge,edge,edge,glass,edge]);
      const a=(i-2)*.22; mesh.position.set(Math.sin(a)*3.4,-Math.abs(i-2)*.28,-Math.abs(i-2)*.55);
      mesh.rotation.set(-.06,a*1.5,a*.55); group.add(mesh);
      const lines=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));
      lines.position.copy(mesh.position); lines.rotation.copy(mesh.rotation); group.add(lines);
    });
    let visible=true,t0=performance.now(),frames=0;
    (window as any).__hero3dFrames=0;
    observer=new IntersectionObserver(e=>{visible=e[0].isIntersecting},{threshold:.05}); observer.observe(el);
    const tick=(t:number)=>{ if(dead)return; raf=requestAnimationFrame(tick); if(!visible)return;
      const s=(t-t0)/1000; group.rotation.y=Math.sin(s*.35)*.16; group.position.y=Math.sin(s*.8)*.08;
      renderer.render(scene,cam); frames++; (window as any).__hero3dFrames=frames; };
    raf=requestAnimationFrame(tick);
   }catch{ if(!dead)setFallback(true) }
  };
  const idle=(window as any).requestIdleCallback? (window as any).requestIdleCallback(start,{timeout:1500}) : setTimeout(start,350);
  return ()=>{dead=true;cancelAnimationFrame(raf);observer?.disconnect();renderer?.dispose?.();ref.current?.replaceChildren();
    if((window as any).cancelIdleCallback)(window as any).cancelIdleCallback(idle); else clearTimeout(idle)};
 },[]);
 if(fallback)return <Fallback/>;
 return <div ref={ref} aria-hidden className="relative mx-auto h-[320px] w-full max-w-[560px] sm:h-[440px]"/>;
}
