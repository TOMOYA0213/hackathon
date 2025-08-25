import { readUserData, writeUserData, readUsers } from './storage.js';
import { diffCoef, showToast } from './utils.js';

export function listQuests(uid){ return readUserData(uid).quests; }
export function saveQuest(uid,q){ const data=readUserData(uid); if(!q.id){ q.id='q_'+Date.now()+Math.random().toString(36).slice(2,6); data.quests.push(q);} else { const i=data.quests.findIndex(x=>x.id===q.id); if(i>=0) data.quests[i]=q; else data.quests.push(q);} writeUserData(uid,data); }
export function deleteQuest(uid,qid){ const data=readUserData(uid); data.quests=data.quests.filter(q=>q.id!==qid); writeUserData(uid,data); }

export function completeQuest(uid, quest, getSteps, addXp, xpRequired){
  const users=readUsers(); const user=users.find(u=>u.id===uid);
  const dStr=new Date().toLocaleDateString('sv-SE'); const steps=getSteps(uid,dStr);
  const base=Number(quest.xpBase||0); const coef=diffCoef[quest.difficulty||'easy']||1.0; let xp=Math.floor(base*coef);
  if(quest.requiresSteps){ const goal=Number(quest.stepGoal||0)||1; const multi=Math.min(1.5, 1.0 + Math.min(steps/goal,1)*0.5); xp=Math.floor(xp*multi); }
  const data=readUserData(uid);
  data.logs.unshift({id:'l_'+Date.now(), date:dStr, questId:quest.id, title:quest.title, category:quest.category, xp, stepsRecorded:steps});
  writeUserData(uid,data);
  addXp(user, xp, xpRequired);
  showToast(`"${quest.title}" 完了 +${xp}XP`);
}