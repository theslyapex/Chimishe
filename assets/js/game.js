(() => {
 const root=document.getElementById('game-root'); if(!root)return;
 const id=new URLSearchParams(location.search).get('id') || root.dataset.gameId;
 let game=null,gameList=[],index=0,answers=[],selected=null,timerInterval=null,timerDeadline=null,timerExpired=false;
 const params=new URLSearchParams(location.search);
 const dailyMode=params.get('daily')==='1';
 const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 const faNumber=value=>new Intl.NumberFormat('fa-IR').format(value);
 const iconImg=(name)=>'<img class="ui-icon" src="https://img.icons8.com/ios7/48/'+name+'.png" width="18" height="18" alt="" aria-hidden="true">';
 const safeParam=(key,max=180)=>String(params.get(key)||'').slice(0,max);
 function completeDailyChallenge(){
  if(!dailyMode)return;
  try{
   const today=dateKey(new Date());
   const state=JSON.parse(localStorage.getItem('chimishe.daily.v1')||'{}');
   if(state.lastCompleted===today)return;
   const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
   const nextStreak=state.lastCompleted===dateKey(yesterday)?Number(state.streak||0)+1:1;
   localStorage.setItem('chimishe.daily.v1',JSON.stringify({
    lastCompleted:today,
    streak:nextStreak,
    best:Math.max(Number(state.best||0),nextStreak)
   }));
  }catch(_){}
 }

 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const titleFor=()=>game?.title||'بازی چی میشه؟';
 function nextGameHref(){
  const candidates=gameList.filter(item=>item.id!==game?.id);
  if(!candidates.length)return '/';
  const next=candidates[Math.floor(Math.random()*candidates.length)];
  return next.page||('/play.html?id='+encodeURIComponent(next.id));
 }
 const timerSeconds=()=>game?.type!=='poll'&&game?.timer?.enabled===true&&Number.isFinite(Number(game.timer.seconds))&&Number(game.timer.seconds)>0?Math.floor(Number(game.timer.seconds)):0;
 function stopQuizTimer(){if(timerInterval!==null){clearInterval(timerInterval);timerInterval=null}}
 function updateQuizTimer(){
  const remaining=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));
  const value=root.querySelector('#timer-value');
  if(value)value.textContent=faNumber(Math.floor(remaining/60)).padStart(2,'۰')+':'+faNumber(remaining%60).padStart(2,'۰');
  const badge=root.querySelector('.game-timer');
  if(badge)badge.classList.toggle('is-urgent',remaining<=10);
  if(remaining<=0){timerExpired=true;stopQuizTimer();renderResult(true)}
 }
 function startQuizTimer(){
  const seconds=timerSeconds();if(!seconds||timerExpired)return;
  if(timerDeadline===null)timerDeadline=Date.now()+seconds*1000;
  if(timerInterval===null&&!timerExpired)timerInterval=setInterval(updateQuizTimer,200);
 }
 function renderQuestion(){
  startQuizTimer();
  const q=game.questions[index];selected=null;
  root.innerHTML=`<div class="game-meta"><span>${esc(titleFor())}</span><span>سؤال ${index+1} از ${game.questions.length}</span>${timerSeconds()?'<span class="game-timer" role="timer" aria-live="off">'+iconImg('hourglass')+'<span id="timer-value">--:--</span></span>':''}</div><div class="progress"><span style="width:${(index/game.questions.length)*100}%"></span></div><h1>${esc(q.question)}</h1><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-answer="${i}">${esc(a.text)}</button>`).join('')}</div><button class="btn btn-primary game-next" disabled>ادامه ←</button>`;
  root.querySelectorAll('[data-answer]').forEach(btn=>btn.addEventListener('click',()=>{
   selected=Number(btn.dataset.answer);root.querySelectorAll('[data-answer]').forEach(b=>b.classList.toggle('selected',b===btn));root.querySelector('.game-next').disabled=false;
  }));
  root.querySelector('.game-next').addEventListener('click',()=>{if(selected===null)return;answers.push(selected);if(index<game.questions.length-1){index++;renderQuestion()}else renderResult()});
 }
 function renderResult(timeExpired=false){
  stopQuizTimer();
  const correct=game.questions.reduce((n,q,i)=>n+(q.answers[answers[i]]?.correct?1:0),0);
  const score=game.type==='personality'?game.questions.reduce((n,q,i)=>n+(q.answers[answers[i]]?.score||0),0):correct;
  const max=game.type==='personality'?game.questions.length*3:game.questions.length;
  const result=game.type==='personality'?(game.results.find(r=>score>=r.min&&score<=r.max)||game.results[0]):null;
  const heading=timeExpired?'زمانت تموم شد!':(result?.title||(game.type==='poll'?'انتخابت ثبت شد!':correct===game.questions.length?'عالی بود!':correct>=Math.ceil(game.questions.length/2)?'خوب پیش رفتی!':'یه بار دیگه امتحان کن!'));
  const description=timeExpired?`زمان آزمون به پایان رسید. از ${game.questions.length} سؤال، ${answers.length} سؤال را پاسخ دادی و ${correct} پاسخ درست داشتی.`:(result?.description||(game.type==='poll'?'این انتخاب توئه. برای دیدن نتیجه واقعی رأی کاربران، باید رأی‌گیری آنلاین به سرور متصل بشه.':`از ${game.questions.length} سؤال، ${correct} پاسخ درست دادی.`));
  const explanations=game.questions.map((q,i)=>q.explanation?`<div class="result-explain"><b>نکته:</b> ${esc(q.explanation)}</div>`:'').join('');
  completeDailyChallenge();
  const shownScore=game.type==='personality'?score:correct;const shownMax=game.type==='personality'?max:game.questions.length;const percent=Math.round(shownScore/Math.max(1,shownMax)*100);
  root.innerHTML=`<div class="result-mark"><img class="ui-icon" src="https://img.icons8.com/ios7/48/trophy--v1.png" width="34" height="34" alt=""></div><span class="eyebrow">نتیجه بازی تو</span><h1>${esc(heading)}</h1><div class="result-highlight"><span>امتیاز تو</span><strong>${faNumber(shownScore)} از ${faNumber(shownMax)}</strong><div class="result-meter"><span style="width:${percent}%"></span></div><small>${faNumber(percent)}٪ عملکرد</small></div><p class="result-copy">${esc(description)}</p>${explanations}<div class="share-actions"><button class="btn btn-primary" id="share-result"><img class="ui-icon" src="https://img.icons8.com/ios7/48/share.png" width="18" height="18" alt=""> اشتراک‌گذاری نتیجه</button><button class="btn secondary-btn" id="copy-result-link"><img class="ui-icon" src="https://img.icons8.com/ios7/48/copy.png" width="18" height="18" alt=""> کپی لینک نتیجه</button><button class="btn secondary-btn" id="retry"><img class="ui-icon" src="https://img.icons8.com/ios7/48/restart.png" width="18" height="18" alt=""> دوباره بازی می‌کنم</button><a class="btn secondary-btn" href="${esc(nextGameHref())}">${iconImg('shuffle')} یه بازی دیگه</a></div>`;
  document.getElementById('copy-result-link').onclick=async()=>{const u=new URL(location.href);u.searchParams.set('shared','1');u.searchParams.set('title',heading);u.searchParams.set('desc',description);u.searchParams.set('type',game.type);u.searchParams.set('score',String(shownScore));u.searchParams.set('max',String(shownMax));try{await navigator.clipboard.writeText(u.toString());document.getElementById('copy-result-link').innerHTML=iconImg('copy')+' لینک کپی شد'}catch(_){window.prompt('لینک نتیجه را کپی کن:',u.toString())}};
  document.getElementById('retry').onclick=()=>{stopQuizTimer();timerDeadline=null;timerExpired=false;index=0;answers=[];renderQuestion()};
  document.getElementById('share-result').onclick=async()=>{
   const shareText=`من توی «${titleFor()}» شرکت کردم و نتیجه‌ام شد: ${heading}؛ تو هم امتحان کن!`;
   const shareUrl=new URL(location.href);shareUrl.searchParams.set('shared','1');shareUrl.searchParams.set('title',heading);shareUrl.searchParams.set('desc',description);shareUrl.searchParams.set('type',game.type);shareUrl.searchParams.set('score',String(shownScore));shareUrl.searchParams.set('max',String(shownMax));
   const shareData={title:'چی میشه؟',text:shareText,url:shareUrl.toString()};
   try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareText+' '+shareUrl.toString());document.getElementById('share-result').innerHTML=iconImg('copy')+' لینک و نتیجه کپی شد'}else window.prompt('این متن رو کپی کن:',shareText+' '+shareUrl.toString())}catch(e){if(e.name!=='AbortError')window.prompt('لینک بازی:',location.href)}
  };
 }
 fetch('/data/games.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  gameList=data.games||[];
  game=gameList.find(g=>g.id===id);
  if(!game){root.innerHTML='<div class="error-box"><h1>این بازی پیدا نشد!</h1><a class="text-link" href="/">برگشت به بازی‌ها ←</a></div>';return}
  document.title=game.title+' | چی میشه؟';
  const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=game.description;
 function renderSharedResult(){
  const sharedTitle=safeParam('title');const sharedDescription=safeParam('desc',260);const sharedType=safeParam('type',24);const sharedChoice=safeParam('choice',100);
  const score=Number(params.get('score'));const max=Number(params.get('max'));
  const summary=sharedType==='poll'?(sharedChoice?'انتخاب: '+sharedChoice:'نتیجه یک انتخاب'):(Number.isFinite(score)&&Number.isFinite(max)&&max>0&&score>=0&&score<=max?faNumber(score)+' از '+faNumber(max):'نتیجه بازی');
  const cleanUrl=new URL(location.href);['shared','title','desc','type','score','max'].forEach(key=>cleanUrl.searchParams.delete(key));
  root.innerHTML='<div class="shared-result"><div class="shared-result-head">'+iconImg('trophy--v1')+'<span class="eyebrow">نتیجه‌ای که به اشتراک گذاشته شده</span></div><h1>'+esc(sharedTitle||titleFor())+'</h1><div class="shared-score">'+esc(summary)+'</div><p class="result-copy">'+esc(sharedDescription||'این نتیجه از طرف یکی از دوستانت به اشتراک گذاشته شده است.')+'</p><p class="shared-note">این نتیجه توسط فرستنده وارد شده و به‌صورت آنلاین تأیید نشده است.</p><div class="share-actions"><button class="btn btn-primary" id="play-shared">'+iconImg('play--v1')+' منم بازی می‌کنم</button><button class="btn secondary-btn" id="copy-challenge">'+iconImg('copy')+' کپی لینک بازی</button></div></div>';
  document.getElementById('play-shared').onclick=()=>{history.replaceState({},'',cleanUrl);params.delete('shared');index=0;answers=[];if(game.type==='poll')renderPoll();else renderQuestion()};
  document.getElementById('copy-challenge').onclick=async()=>{try{await navigator.clipboard.writeText(cleanUrl.toString());document.getElementById('copy-challenge').innerHTML=iconImg('copy')+' لینک کپی شد'}catch(_){window.prompt('لینک بازی:',cleanUrl.toString())}};
 }
  if(params.get('shared')==='1')renderSharedResult();else if(game.type==='poll')renderPoll();else renderQuestion();
 }).catch(()=>{root.innerHTML='<p class="error-box">بارگذاری بازی با مشکل روبه‌رو شد. دوباره تلاش کن.</p>'});
 function renderPoll(){
  const q=game.questions[0];let chosen=null;
  root.innerHTML=`<span class="eyebrow">نظرسنجی سرگرم‌کننده</span><h1>${esc(q.question)}</h1><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-poll="${i}">${esc(a.text)}</button>`).join('')}</div><button class="btn btn-primary game-next" id="poll-submit" disabled>ثبت انتخاب</button><p class="poll-note">${esc(q.explanation||'')}</p>`;
  root.querySelectorAll('[data-poll]').forEach(b=>b.onclick=()=>{chosen=Number(b.dataset.poll);root.querySelectorAll('[data-poll]').forEach(x=>x.classList.toggle('selected',x===b));document.getElementById('poll-submit').disabled=false});
  document.getElementById('poll-submit').onclick=()=>{if(chosen===null)return;completeDailyChallenge();const choice=q.answers[chosen].text;const heading='انتخابت ثبت شد!';const description='من این گزینه رو انتخاب کردم. تو کدوم رو انتخاب می‌کنی؟';const shareUrl=new URL(location.href);shareUrl.searchParams.set('shared','1');shareUrl.searchParams.set('title',heading);shareUrl.searchParams.set('desc',description);shareUrl.searchParams.set('type','poll');shareUrl.searchParams.set('choice',choice);root.innerHTML=`<div class="result-mark">${iconImg('trophy--v1')}</div><span class="eyebrow">انتخاب تو</span><h1>${heading}</h1><div class="result-highlight"><span>انتخاب تو</span><strong>${esc(choice)}</strong></div><p class="result-copy">${description}</p><p class="shared-note">رأی‌گیری آنلاین هنوز فعال نیست؛ این انتخاب فقط در نتیجه اشتراک‌گذاری‌شده نمایش داده می‌شود.</p><div class="share-actions"><button class="btn btn-primary" id="share-poll">${iconImg('share')} اشتراک‌گذاری نتیجه</button><button class="btn secondary-btn" id="copy-poll">${iconImg('copy')} کپی لینک نتیجه</button><button class="btn secondary-btn" id="retry-poll">${iconImg('restart')} دوباره انتخاب می‌کنم</button><a class="btn secondary-btn" href="${esc(nextGameHref())}">${iconImg('shuffle')} یه بازی دیگه</a></div>`;document.getElementById('share-poll').onclick=async()=>{try{if(navigator.share)await navigator.share({title:'چی میشه؟',text:'من در «'+titleFor()+'» انتخاب کردم: '+choice,url:shareUrl.toString()});else{await navigator.clipboard.writeText(shareUrl.toString());document.getElementById('share-poll').innerHTML=iconImg('copy')+' لینک کپی شد'}}catch(_){window.prompt('لینک نتیجه را کپی کن:',shareUrl.toString())}};document.getElementById('copy-poll').onclick=async()=>{try{await navigator.clipboard.writeText(shareUrl.toString());document.getElementById('copy-poll').innerHTML=iconImg('copy')+' لینک کپی شد'}catch(_){window.prompt('لینک نتیجه را کپی کن:',shareUrl.toString())}};document.getElementById('retry-poll').onclick=()=>renderPoll()};
 }
})();