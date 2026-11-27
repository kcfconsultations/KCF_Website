import {useEntries} from '../../content/ContentProvider.jsx';
import React from 'react';

export default function KineticKcfMarquee() {

  const items=useEntries('marquee-item');
  return (
    <div 
      data-component="strategy-marquee"
      className="relative py-6 bg-[#040407] border-y border-zinc-800/80 overflow-hidden select-none group cursor-crosshair"
    >
      {/* Ambient Red Glows on sides */}
      <div className="absolute left-0 inset-y-0 w-24 bg-gradient-to-r from-[#040407] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-24 bg-gradient-to-l from-[#040407] to-transparent z-10 pointer-events-none" />

      {/* Infinite scrolling animated marquee */}
      <div className="flex whitespace-nowrap animate-marquee">
        {[1, 2, 3, 4].map((set) => (
          <div key={set} data-part="repeat" aria-hidden={set !== 1} className="flex items-center gap-8 mx-4 text-xs sm:text-sm font-mono tracking-widest uppercase">
            
            {items.map(item=><React.Fragment key={item.slug}><span className={item.emphasis?'text-white font-bold':'text-zinc-400'}>{item.label}</span><span className="text-red-500">•</span></React.Fragment>)}
          </div>
        ))}
      </div>
    </div>
  );
}

