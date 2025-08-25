// 端末ローカルに保存するストレージ層
const KEY_USERS='sq_users'; // [{id,email,name,passHash,salt,level,xp,lastLoginAt,streakDays,friends:[]}]
const KEY_SESSION='sq_session'; // {userId}
const KEY_DATA_PREFIX='sq_user_'; // per-user JSON

export function readUsers(){ return JSON.parse(localStorage.getItem(KEY_USERS)||'[]'); }
export function writeUsers(list){ localStorage.setItem(KEY_USERS, JSON.stringify(list)); }
export function setSession(userId){ localStorage.setItem(KEY_SESSION, JSON.stringify({userId})); }
export function getSession(){ return JSON.parse(localStorage.getItem(KEY_SESSION)||'null'); }
export function clearSession(){ localStorage.removeItem(KEY_SESSION); }

export function readUserData(uid){ const raw=localStorage.getItem(KEY_DATA_PREFIX+uid); if(raw) return JSON.parse(raw); const data={ profile:{}, quests:[], logs:[], steps:{}, bonuses:[], stamps:[], friends:[] }; localStorage.setItem(KEY_DATA_PREFIX+uid, JSON.stringify(data)); return data; }
export function writeUserData(uid,data){ localStorage.setItem(KEY_DATA_PREFIX+uid, JSON.stringify(data)); }