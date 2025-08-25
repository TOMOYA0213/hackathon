export const $ = (sel, root=document) => root.querySelector(sel);
export const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
export const todayStr = (d=new Date()) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD
export const ymd = (d=new Date()) => ({y:d.getFullYear(), m:d.getMonth()+1, d:d.getDate()});
export const startOfWeek = (d=new Date()) => { const nd=new Date(d); const day=(nd.getDay()+6)%7; nd.setDate(nd.getDate()-day); nd.setHours(0,0,0,0); return nd; };
export const endOfWeek = (d=new Date()) => { const s=startOfWeek(d); const e=new Date(s); e.setDate(s.getDate()+6); e.setHours(23,59,59,999); return e; };
export const fmt = (n) => Number(n||0).toLocaleString();
export const showToast = (msg) => { const t=$('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1600); };
export const diffCoef = { easy:1.0, medium:1.5, hard:2.0 };
export function xpRequired(level){ return Math.floor(100 * Math.pow(level,1.5)); }
export async function sha256Hex(str){ const enc=new TextEncoder(); const buf=await crypto.subtle.digest('SHA-256', enc.encode(str)); return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join(''); }
export function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }