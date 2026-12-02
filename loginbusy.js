(function(){
  window.showLoginBusy=function(t){var b=document.getElementById('loginBusy');if(!b)return;if(t)document.getElementById('loginBusyText').textContent=t;b.classList.add('show');};
  window.hideLoginBusy=function(){var b=document.getElementById('loginBusy');if(b)b.classList.remove('show');};
  // After the reload, keep the overlay up while the session is restored
  try{ if(sessionStorage.getItem('chub_ref_session_v5') && !/[?&]refinfo=/.test(location.search)) window.showLoginBusy('Loading your workspace…'); }catch(e){}
})();
