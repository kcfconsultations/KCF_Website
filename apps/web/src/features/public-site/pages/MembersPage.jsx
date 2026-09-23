import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {useContent,useEntries,useMediaAlt,EventAction} from '../content/ContentProvider.jsx';
function Member({member}){
  const alt=useMediaAlt(member.photo);
  return <article data-component="member-card" className="rounded-2xl border border-zinc-800 bg-[#0c0c10] p-6 space-y-4">
    {member.photo&&<img src={member.photo} alt={alt||member.name} className="w-24 h-24 rounded-full object-cover" loading="lazy"/>}
    <div><h2 className="text-xl font-bold text-white">{member.name}</h2><p className="text-red-400">{member.role}</p><p className="text-xs text-zinc-400">{[member.memberType,member.cohort,member.graduationYear].filter(Boolean).join(' · ')}</p></div>
    <p className="whitespace-pre-line text-zinc-300">{member.biography}</p><p>{member.skills.join(' · ')}</p>
    {member.projectCredits.length>0&&<ul>{member.projectCredits.map(p=><li key={p}>{p}</li>)}</ul>}
    {member.placements.length>0&&<p>{member.placements.join(' · ')}</p>}
    <div className="flex flex-wrap gap-4">{member.links.map(l=><a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="text-red-400">{l.label}</a>)}</div>
  </article>;
}
export default function MembersPage(){
  const content=useContent('member-page');const members=useEntries('member');const teams=useEntries('team');
  const [query,setQuery]=useState('');const [type,setType]=useState('');const [team,setTeam]=useState('');
  const visible=[...members].sort((a,b)=>Number(b.featured)-Number(a.featured)).filter(m=>(!type||m.memberType===type)&&(!team||m.teamSlugs.includes(team))&&[m.name,m.role,...m.skills].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <div data-page="members" className="min-h-screen pt-32 pb-24 max-w-7xl mx-auto px-6">
    <h1 id="members-title" className="text-4xl sm:text-6xl text-white font-extrabold">{content.title}</h1><p className="text-zinc-400 mt-5 mb-8 max-w-2xl">{content.description}</p>
    <div className="flex flex-wrap gap-4 mb-8">
      <label>Search<input className="block bg-zinc-900 border border-zinc-700 p-3 rounded" value={query} onChange={e=>setQuery(e.target.value)} placeholder={content.copy.searchPlaceholder}/></label>
      <label>Member type<select className="block bg-zinc-900 border border-zinc-700 p-3 rounded" value={type} onChange={e=>setType(e.target.value)}><option value="">{content.copy.allTypes}</option>{['leadership','member','alumni','mentor'].map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Team<select className="block bg-zinc-900 border border-zinc-700 p-3 rounded" value={team} onChange={e=>setTeam(e.target.value)}><option value="">{content.copy.allTeams}</option>{teams.map(t=><option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
    </div>
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{visible.map(m=><Member key={m.slug} member={m}/>)}</div>
    {!visible.length&&<p role="status" className="py-12 text-zinc-400">{members.length?'No members match your search.':content.emptyMessage}</p>}
    <div className="flex gap-4 mt-12"><EventAction className="bg-red-600 rounded-lg px-6 py-3 text-white"/><Link to="/connect" className="border border-zinc-700 rounded-lg px-6 py-3">Connect</Link></div>
  </div>;
}
