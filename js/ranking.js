import { startOfWeek, endOfWeek } from './utils.js';
import { readUserData, readUsers } from './storage.js';

export function weeklyXp(uid, d=new Date()){
  const data=readUserData(uid); const s=startOfWeek(d), e=endOfWeek(d); let sum=0;
  for(const log of data.logs){ const ld=new Date(log.date); if(ld>=s && ld<=e) sum+=Number(log.xp||0); }
  return sum;
}

export function computeRanking(uid){
  const users=readUsers(); const me=users.find(u=>u.id===uid); const friendIds=(readUserData(uid).friends)||[];
  const scope=[me, ...users.filter(u=>friendIds.includes(u.id))];
  const rows=scope.map(u=>({id:u.id,name:u.name,xp:weeklyXp(u.id)})).sort((a,b)=>b.xp-a.xp);
  return rows.map((r,i)=>({...r,rank:i+1}));
}