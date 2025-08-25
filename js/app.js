import { refreshAuthList, refreshHeader, showView, refreshHome, refreshQuestList, refreshMyPage, refreshFriends, refreshRanking, refreshSettings, bindEvents, maybeSeed } from './ui.js';
import { currentUser } from './auth.js';

(function init(){
  bindEvents();
  refreshAuthList();
  const u=currentUser();
  if(u){ maybeSeed(u.id); refreshHeader(); showView('home'); refreshHome(); refreshQuestList(); refreshMyPage(); refreshFriends(); refreshRanking(); refreshSettings(); }
  else{ showView('auth'); }
})();