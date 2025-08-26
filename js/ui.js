import { $, todayStr, startOfWeek, endOfWeek, fmt, showToast, xpRequired } from './utils.js';
import { readUsers, readUserData, writeUserData, writeUsers } from './storage.js';
import { register, login, currentUser, saveUser, canClaimBonus, claimBonus, addXp } from './auth.js';
import { addSteps, getSteps, getWeekSteps, toggleStepper } from './steps.js';
import { listQuests, saveQuest, deleteQuest, completeQuest } from './quests.js';
import { getFriends, setFriends } from './friends.js';
import { computeRanking } from './ranking.js';

export function showView(name){ const authed=!!currentUser(); $('#view-auth').style.display=authed?'none':'block'; ['home','quests','mypage','friends','ranking','settings'].forEach(v=>{ const sec=$('#view-'+v); if(sec) sec.style.display=(authed && v===name)?'block':'none'; const btn=document.querySelector(`nav button[data-view="${v}"]`); if(btn) btn.classList.toggle('active', v===name); }); document.querySelector('#main-nav').style.display=authed?'flex':'none'; }

export function refreshAuthList(){ const tbody=$('#auth-user-list tbody'); if(!tbody) return; tbody.innerHTML=''; for(const u of readUsers()){ const tr=document.createElement('tr'); tr.innerHTML=`<td>${u.name}</td><td>${u.email}</td><td>${u.streakDays||0}</td><td>${u.lastLoginAt? new Date(u.lastLoginAt).toLocaleString(): '-'}</td>`; tbody.appendChild(tr);} }

export function refreshHeader(){ const u=currentUser(); $('#header-user').textContent = u? `— ${u.name}（Lv.${u.level}）` : ''; }

export function refreshHome(){ const u=currentUser(); if(!u) return; // 今日のクエスト
  const list=listQuests(u.id); const wrap=$('#today-quests'); wrap.innerHTML=''; document.querySelector('#no-quests-hint').style.display=list.length?'none':'block';
  for(const q of list){ const item=document.createElement('div'); item.className='card'; item.innerHTML=`<div class="between"><div><h3>${q.title}</h3><div class="small muted">カテゴリ: ${q.category||'-'} / 難易度: ${q.difficulty} / 基礎XP: ${q.xpBase}</div>${q.requiresSteps? `<div class="small">歩数連動: 目標 ${q.stepGoal} 歩</div>`:''}</div><div class="right" style="gap:8px"><button class="btn" data-edit="${q.id}">編集</button><button class="btn btn-ac" data-complete="${q.id}">達成</button></div></div>`; wrap.appendChild(item);} 
  wrap.onclick=(e)=>{ const id=e.target.getAttribute('data-edit'); const cid=e.target.getAttribute('data-complete'); if(id){ showView('quests'); loadQuestForm(id);} if(cid){ const q=list.find(x=>x.id===cid); if(q) { const latestUser = currentUser(); completeQuest(latestUser.id,q,getSteps,addXp,xpRequired); refreshHome(); refreshMyPage(); refreshRanking(); } } };
  // ステータス
  document.querySelector('#stat-level').textContent=u.level; document.querySelector('#stat-xp').textContent=u.xp; const need=xpRequired(u.level); const pct=Math.min(99, Math.floor(u.xp/need*100)); document.querySelector('#xpbar-fill').style.width=pct+'%'; document.querySelector('#xp-to-next').textContent=(need - u.xp);
  // 歩数
  const t=todayStr(); document.querySelector('#today-steps').textContent=fmt(getSteps(u.id,t)); document.querySelector('#week-steps').textContent=fmt(getWeekSteps(u.id));
  // スタンプ
  const sb=document.querySelector('#stamp-board'); sb.innerHTML=''; const data=readUserData(u.id); const stamps=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const ds=d.toLocaleDateString('sv-SE'); const has=data.stamps.find(s=>s.date===ds); stamps.push({date:ds, claimed:!!has}); }
  for(const s of stamps){ const div=document.createElement('div'); div.className='stamp'+(s.claimed?' claimed':''); div.innerHTML=`<div style="text-align:center"><div class="small">${s.date.slice(5)}</div><div>${s.claimed?'✔︎':'—'}</div></div>`; sb.appendChild(div); }
  // ボーナスボタン
  document.querySelector('#claim-login-bonus').disabled=!canClaimBonus(u.id);
}

export function loadQuestForm(id){ const u=currentUser(); const list=listQuests(u.id); const q=list.find(x=>x.id===id); document.querySelector('#quest-id').value=q?.id||''; document.querySelector('#quest-title').value=q?.title||''; document.querySelector('#quest-category').value=q?.category||''; document.querySelector('#quest-difficulty').value=q?.difficulty||'easy'; document.querySelector('#quest-xp').value=q?.xpBase||50; document.querySelector('#quest-requires-steps').checked=!!q?.requiresSteps; document.querySelector('#quest-step-goal').value=q?.stepGoal||3000; }

export function refreshQuestList(){ const u=currentUser(); if(!u) return; const wrap=document.querySelector('#quest-list'); wrap.innerHTML=''; for(const q of listQuests(u.id)){ const div=document.createElement('div'); div.className='card'; div.innerHTML=`<div class="between"><div><h3>${q.title}</h3><div class="small muted">${q.category||'-'} / ${q.difficulty} / XP:${q.xpBase}${q.requiresSteps? ` / 目標${q.stepGoal}歩`:''}</div></div><div class="right" style="gap:8px"><button class="btn" data-edit="${q.id}">編集</button><button class="btn btn-danger" data-del="${q.id}">削除</button></div></div>`; wrap.appendChild(div);} wrap.onclick=(e)=>{ const id=e.target.getAttribute('data-edit'); const del=e.target.getAttribute('data-del'); if(id){ loadQuestForm(id);} if(del){ if(confirm('削除しますか？')){ deleteQuest(currentUser().id, del); refreshQuestList(); refreshHome(); } } } }

export function refreshMyPage(){ const u=currentUser(); if(!u) return; document.querySelector('#kpi-week-steps').textContent=fmt(getWeekSteps(u.id)); document.querySelector('#kpi-streak').textContent=`${u.streakDays||0} 日`; const data=readUserData(u.id); const cutoff=new Date(); cutoff.setDate(cutoff.getDate()-28); const freq={}; for(const log of data.logs){ const d=new Date(log.date); if(d<cutoff) break; const c=log.category||'未分類'; freq[c]=(freq[c]||0)+1; } const top=Object.entries(freq).sort((a,b)=>b[1]-a[1])[0]; if(top){ document.querySelector('#kpi-top-category').textContent=top[0]; const total=Object.values(freq).reduce((a,b)=>a+b,0); document.querySelector('#kpi-top-rate').textContent=`達成の ${Math.round(top[1]/total*100)}%`; } else { document.querySelector('#kpi-top-category').textContent='-'; document.querySelector('#kpi-top-rate').textContent=''; }
  const tbody=document.querySelector('#recent-logs tbody'); tbody.innerHTML=''; for(const log of data.logs.slice(0,20)){ const tr=document.createElement('tr'); tr.innerHTML=`<td>${log.date}</td><td>${log.title}</td><td>${log.category||'-'}</td><td>${log.xp}</td><td>${log.stepsRecorded||0}</td>`; tbody.appendChild(tr);} }

export function refreshFriends(){ const u=currentUser(); if(!u) return; const users=readUsers(); const friends=getFriends(u.id); const list=document.querySelector('#friend-list'); list.innerHTML=''; for(const fid of friends){ const fu=users.find(x=>x.id===fid); if(!fu) continue; const div=document.createElement('div'); div.className='card'; div.innerHTML=`<div class="between"><div><strong>${fu.name}</strong><div class="small muted">Lv.${fu.level} / 今週XP:${computeRanking(fu.id)? '' : ''}${/* placeholder */''}</div></div><button class="btn btn-danger" data-remove="${fu.id}">解除</button></div>`; list.appendChild(div);} list.onclick=(e)=>{ const id=e.target.getAttribute('data-remove'); if(id){ const arr=friends.filter(x=>x!==id); setFriends(u.id, arr); refreshFriends(); refreshRanking(); }}
  const sel=document.querySelector('#friend-add-select'); sel.innerHTML=''; for(const c of users){ if(c.id===u.id) continue; if(friends.includes(c.id)) continue; const op=document.createElement('option'); op.value=c.id; op.textContent=`${c.name} (${c.email})`; sel.appendChild(op); }
}

export function refreshRanking(){ const u=currentUser(); if(!u) return; const tbody=document.querySelector('#ranking-table tbody'); tbody.innerHTML=''; const rows=computeRanking(u.id); rows.forEach(r=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${r.rank}</td><td>${r.name}</td><td>${r.xp}</td>`; tbody.appendChild(tr); }); const s=startOfWeek(new Date()); const e=endOfWeek(new Date()); document.querySelector('#rank-week-range').textContent=`${s.toLocaleDateString()} 〜 ${e.toLocaleDateString()}`; }

export function refreshSettings(){ const u=currentUser(); if(!u) return; document.querySelector('#profile-name').value = readUserData(u.id).profile.name || u.name || ''; }

export function maybeSeed(uid){ const data=readUserData(uid); if(data.quests.length>0) return; const samples=[ {title:'朝の散歩', category:'運動', difficulty:'easy', xpBase:50, requiresSteps:true, stepGoal:3000}, {title:'英単語200語', category:'学習', difficulty:'medium', xpBase:80, requiresSteps:false, stepGoal:0}, {title:'部屋の片付け15分', category:'生活', difficulty:'easy', xpBase:40, requiresSteps:false, stepGoal:0} ]; data.quests.push(...samples.map(q=>({...q,id:'q_'+Math.random().toString(36).slice(2,8)}))); writeUserData(uid,data); }

export function bindEvents(){
  // ナビ
  document.querySelectorAll('#main-nav button[data-view]').forEach(btn=>btn.addEventListener('click',()=>{ showView(btn.getAttribute('data-view')); if(btn.getAttribute('data-view')==='quests') refreshQuestList(); if(btn.getAttribute('data-view')==='mypage') refreshMyPage(); if(btn.getAttribute('data-view')==='friends') refreshFriends(); if(btn.getAttribute('data-view')==='ranking') refreshRanking(); if(btn.getAttribute('data-view')==='settings') refreshSettings(); }));
  document.querySelector('#logoutBtn').addEventListener('click',()=>{ localStorage.removeItem('sq_session'); showView('auth'); refreshHeader(); refreshAuthList(); });
  // 認証
  document.querySelector('#reg-submit').addEventListener('click', async()=>{
    const name=document.querySelector('#reg-name').value.trim();
    const email=document.querySelector('#reg-email').value.trim();
    const pw=document.querySelector('#reg-password').value;
    
    if(!name || !email || !pw) {
        return showToast('すべての項目を入力してください');
    }

    const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/;
    if (!emailPattern.test(email)) {
        return showToast('有効なメールアドレスの形式ではありません');
    }

    if (pw.length < 8) {
        return showToast('パスワードは8文字以上で入力してください');
    }
    
    try{
        await register({name,email,password:pw});
        showToast('登録完了。ログインしてください');
        refreshAuthList();
    }catch(e){
        showToast(e.message);
    }
  });
  document.querySelector('#login-submit').addEventListener('click', async()=>{ const email=document.querySelector('#login-email').value.trim(); const pw=document.querySelector('#login-password').value; try{ const u=await login({email,password:pw}); maybeSeed(u.id); refreshHeader(); showView('home'); refreshHome(); refreshQuestList(); refreshMyPage(); refreshFriends(); refreshRanking(); refreshSettings(); }catch(e){ showToast(e.message); } });
  // ボーナス
  document.querySelector('#claim-login-bonus').addEventListener('click',()=>{ const u=currentUser(); if(!u) return; const r=claimBonus(u.id, xpRequired); if(r.ok){ showToast(`ログインボーナス +${r.reward}XP (連続${r.streak}日)`); refreshHome(); refreshMyPage(); } });
  // 歩数
  document.querySelector('#steps-add').addEventListener('click',()=>{ const u=currentUser(); const v=Number(document.querySelector('#steps-input').value||0); if(v>0){ addSteps(u.id, new Date().toLocaleDateString('sv-SE'), v); document.querySelector('#steps-input').value=''; refreshHome(); refreshMyPage(); } });
  document.querySelector('#toggle-stepper').addEventListener('click',()=>{ const u=currentUser(); toggleStepper((state,count)=>{ if(state==='started') document.querySelector('#stepper-status').textContent='計測中…'; else if(state==='tick'){ document.querySelector('#stepper-status').textContent=`計測中… 推定 ${count} 歩`; } else if(state==='stopped'){ document.querySelector('#stepper-status').textContent=`停止`; if(count>0){ const t=new Date().toLocaleDateString('sv-SE'); addSteps(u.id,t,count); refreshHome(); refreshMyPage(); } } else if(state==='denied'){ showToast('センサー権限が必要'); } else if(state==='error'){ showToast('センサー初期化に失敗'); } }); });
  // クエストフォーム
  document.querySelector('#quest-save').addEventListener('click',()=>{ const u=currentUser(); const id=document.querySelector('#quest-id').value||null; const q={ id, title:document.querySelector('#quest-title').value.trim(), category:document.querySelector('#quest-category').value.trim(), difficulty:document.querySelector('#quest-difficulty').value, xpBase:Number(document.querySelector('#quest-xp').value||0), requiresSteps:document.querySelector('#quest-requires-steps').checked, stepGoal:Number(document.querySelector('#quest-step-goal').value||0) }; if(!q.title||q.xpBase<=0) return showToast('タイトル/XPを確認'); saveQuest(u.id,q); loadQuestForm(null); refreshQuestList(); refreshHome(); showToast('保存した'); });
  document.querySelector('#quest-reset').addEventListener('click',()=>loadQuestForm(null));
  // フレンド
  document.querySelector('#friend-add-btn').addEventListener('click',()=>{ const u=currentUser(); const sel=document.querySelector('#friend-add-select'); const id=sel.value; if(!id) return; const list=getFriends(u.id); if(!list.includes(id)){ list.push(id); setFriends(u.id,list); refreshFriends(); refreshRanking(); showToast('フレンドを追加'); } });
  // プロフィール
  document.querySelector('#profile-save').addEventListener('click',()=>{ const u=currentUser(); const data=readUserData(u.id); data.profile.name=document.querySelector('#profile-name').value.trim(); writeUserData(u.id,data); const users=readUsers(); const me=users.find(x=>x.id===u.id); me.name=data.profile.name||me.name; writeUsers(users); refreshHeader(); showToast('プロフィールを保存'); });
  // エクスポート/インポート
  document.querySelector('#export-btn').addEventListener('click',()=>{ const blob=new Blob([JSON.stringify({users:readUsers(), session:JSON.parse(localStorage.getItem('sq_session')||'null'), perUser:Object.fromEntries(readUsers().map(u=>[u.id, readUserData(u.id)]))}, null, 2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='selfquest_backup.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); });
  document.querySelector('#import-file').addEventListener('change', async(e)=>{ const file=e.target.files[0]; if(!file) return; try{ const text=await file.text(); const obj=JSON.parse(text); if(obj.users) writeUsers(obj.users); if(obj.session) localStorage.setItem('sq_session', JSON.stringify(obj.session)); if(obj.perUser){ for(const [uid,data] of Object.entries(obj.perUser)) writeUserData(uid,data); } showToast('インポート完了'); refreshAuthList(); if(currentUser()){ refreshHeader(); showView('home'); refreshHome(); refreshQuestList(); refreshMyPage(); refreshFriends(); refreshRanking(); refreshSettings(); } }catch(err){ showToast('インポート失敗: '+err.message); } });
}

export async function showRandomPokemon() { // <--- "export" を追加
  const TOTAL_POKEMON = 1025;
  const randomId = Math.floor(Math.random() * TOTAL_POKEMON) + 1;

  const displayArea = document.getElementById('levelup-pokemon-display');
  if (!displayArea) {
    console.error('表示エリア #levelup-pokemon-display が見つかりません。');
    return;
  }

  displayArea.innerHTML = '';
  displayArea.style.display = 'block';

  try {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${randomId}`);
    if (!response.ok) throw new Error('APIからのデータ取得に失敗');
    const pokemonData = await response.json();

    const pokemonImage = pokemonData.sprites.front_default;
    const speciesUrl = pokemonData.species.url;

    const speciesResponse = await fetch(speciesUrl);
    if (!speciesResponse.ok) throw new Error('ポケモン種族データの取得に失敗');
    const speciesData = await speciesResponse.json();

    let pokemonName = pokemonData.name.charAt(0).toUpperCase() + pokemonData.name.slice(1); // デフォルトは英語名
    
    const jaNameObject = speciesData.names.find(nameInfo => nameInfo.language.name === 'ja-Hrkt');
    if (jaNameObject) {
      pokemonName = jaNameObject.name; 
    }

    displayArea.innerHTML = `
      <div class="levelup-reward card">
        <h3>レベルアップ！</h3>
        <p>新しいポケモン「${pokemonName}」と出会った！</p>
        <img src="${pokemonImage}" alt="${pokemonName}の画像" style="width: 120px; image-rendering: pixelated;">
      </div>
    `;
    // 5秒後に自動で消す
    setTimeout(() => {
      displayArea.style.display = 'none';
    }, 5000);

  } catch (error) {
    console.error('エラー:', error);
    displayArea.innerHTML = '<p>ポケモンの表示に失敗しました。</p>';
  }
}


