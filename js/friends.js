import { readUserData, writeUserData } from './storage.js';
export function getFriends(uid){ const data=readUserData(uid); return data.friends||[]; }
export function setFriends(uid,list){ const data=readUserData(uid); data.friends=list; writeUserData(uid,data); }