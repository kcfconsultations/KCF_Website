import React,{useEffect,useRef} from 'react';
let loading;
function load(){
    if(window.turnstile)return Promise.resolve();
    if(!loading)
        loading=new Promise(
            (resolve,reject)=>{
                const script=document.createElement('script');
                script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async=true;
                script.onload=resolve;
                script.onerror=()=>{
                    loading=null;reject(new Error('Verification unavailable'));
                };
                document.head.appendChild(script);
            }
        );
    return loading;
}
export default function Turnstile({onToken,resetKey=0}){const ref=useRef(null);const callback=useRef(onToken);useEffect(()=>{callback.current=onToken;},[onToken]);useEffect(()=>{let disposed=false;let id;void load().then(()=>{if(!disposed)id=window.turnstile.render(ref.current,{sitekey:import.meta.env.VITE_TURNSTILE_SITE_KEY||'1x00000000000000000000AA',callback:token=>callback.current(token),'expired-callback':()=>callback.current(''),'error-callback':()=>callback.current('')});}).catch(()=>callback.current(''));return()=>{disposed=true;if(id!==undefined)window.turnstile?.remove(id);};},[resetKey]);return <div ref={ref}/>;}
