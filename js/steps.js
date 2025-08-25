import { startOfWeek, endOfWeek } from './utils.js';
import { readUserData, writeUserData } from './storage.js';

export function addSteps(uid, dateStr, steps){ const data=readUserData(uid); const cur=data.steps[dateStr]||0; data.steps[dateStr]=cur+Math.max(0,Number(steps||0)); writeUserData(uid,data); }
export function getSteps(uid, dateStr){ const data=readUserData(uid); return data.steps[dateStr]||0; }
export function getWeekSteps(uid, d=new Date()){ const s=startOfWeek(d), e=endOfWeek(d); const data=readUserData(uid); let total=0; for(let day=new Date(s); day<=e; day.setDate(day.getDate()+1)){ total+=data.steps[day.toLocaleDateString('sv-SE')]||0; } return total; }

// 実験的：端末センサーで簡易歩数
export const stepper={running:false,count:0,lastMag:0,handler:null};
export async function toggleStepper(onTick){
  if(stepper.running){ stepper.running=false; window.removeEventListener('devicemotion', stepper.handler); onTick('stopped'); return; }
  if(typeof DeviceMotionEvent!=='undefined' && typeof DeviceMotionEvent.requestPermission==='function'){
    try{ const r=await DeviceMotionEvent.requestPermission(); if(r!=='granted') return onTick('denied'); }catch{ return onTick('error'); }
  }
  stepper.running=true; stepper.count=0; stepper.lastMag=0;
  stepper.handler=(ev)=>{ const a=ev.accelerationIncludingGravity; if(!a) return; const mag=Math.sqrt((a.x||0)**2+(a.y||0)**2+(a.z||0)**2); if(mag>14 && stepper.lastMag<=14) stepper.count++; stepper.lastMag=mag; onTick('tick', stepper.count); };
  window.addEventListener('devicemotion', stepper.handler);
  onTick('started');
}