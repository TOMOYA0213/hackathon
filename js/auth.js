import { showRandomPokemon } from './ui.js';
import { sha256Hex, showToast } from './utils.js';
import { readUsers, writeUsers, setSession, getSession, readUserData, writeUserData } from './storage.js';

export async function register({name,email,password}){
  const users=readUsers(); if(users.find(u=>u.email===email)) throw new Error('このメールは既に登録されている');
  const salt=Math.random().toString(36).slice(2); const passHash=await sha256Hex(password+salt);
  const id='u_'+Date.now()+Math.random().toString(36).slice(2,6);
  const user={id,email,name,passHash,salt,level:1,xp:0,lastLoginAt:null,streakDays:0,friends:[]};
  users.push(user); writeUsers(users);
  writeUserData(id,{ profile:{name,email}, quests:[], logs:[], steps:{}, bonuses:[], stamps:[], friends:[] });
  return user;
}

export async function login({email,password}){
  const users=readUsers(); const user=users.find(u=>u.email===email); if(!user) throw new Error('ユーザが見つからない');
  const passHash=await sha256Hex(password+user.salt); if(passHash!==user.passHash) throw new Error('パスワードが違う');
  setSession(user.id); return user;
}

export function currentUser(){ const s=getSession(); if(!s) return null; const users=readUsers(); return users.find(u=>u.id===s.userId)||null; }
export function saveUser(user){ const users=readUsers(); const i=users.findIndex(u=>u.id===user.id); if(i>=0){ users[i]=user; writeUsers(users);} }

export function addXp(user, amount, xpRequired){
  user.xp += amount;
  while(user.xp >= xpRequired(user.level)){
    console.log('レベルアップを検知！ポケモン表示処理を呼び出します。'); 
    
    user.xp -= xpRequired(user.level);
    user.level += 1;
    showToast(`レベルアップ！ Lv.${user.level}`);
    showRandomPokemon();
  }
  saveUser(user);
}

// ログインボーナス/スタンプ
export function canClaimBonus(uid){ const data=readUserData(uid); const today=new Date().toLocaleDateString('sv-SE'); return !data.bonuses.find(b=>b.date===today); }
export function claimBonus(uid, xpRequired){
  const data=readUserData(uid); const today=new Date().toLocaleDateString('sv-SE'); if(data.bonuses.find(b=>b.date===today)) return {ok:false};
  const users=readUsers(); const user=users.find(u=>u.id===uid); const t=new Date(); t.setHours(0,0,0,0);
  if(user.lastLoginAt){ const last=new Date(user.lastLoginAt); last.setHours(0,0,0,0); const diff=(t-last)/86400000; if(diff===1) user.streakDays+=1; else if(diff>1) user.streakDays=1; }
  else user.streakDays=1;
  user.lastLoginAt=new Date().toISOString(); writeUsers(users);
  const cycle=((user.streakDays-1)%7)+1; const reward=[10,15,20,25,30,40,50][cycle-1];
  data.bonuses.push({date:today, xp:reward}); data.stamps.push({date:today}); writeUserData(uid,data);
  addXp(user, reward, xpRequired);
  return {ok:true, reward, streak:user.streakDays, cycle};
}