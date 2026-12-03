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

 function renderMiniResult(title,description,headline,retry,completed=true){
  stopQuizTimer();if(completed)completeDailyChallenge();
  root.innerHTML=`<div class="result-mark">${iconImg('trophy--v1')}</div><span class="eyebrow">نتیجه چالش مهارتی</span><h1>${esc(title)}</h1><div class="result-highlight"><span>عملکرد تو</span><strong>${esc(headline)}</strong></div><p class="result-copy">${esc(description)}</p><div class="share-actions"><button class="btn btn-primary" id="share-mini-result">${iconImg('share')} اشتراک‌گذاری نتیجه</button><button class="btn secondary-btn" id="retry-mini-result">${iconImg('restart')} دوباره بازی می‌کنم</button><a class="btn secondary-btn" href="${esc(nextGameHref())}">${iconImg('shuffle')} یه بازی دیگه</a></div>`;
  const shareText=`در چالش «${titleFor()}» نتیجه من: ${headline}. تو هم امتحان کن!`;const shareUrl=new URL(location.href);shareUrl.searchParams.set('shared','1');shareUrl.searchParams.set('title',title);shareUrl.searchParams.set('desc',description);shareUrl.searchParams.set('type','challenge');shareUrl.searchParams.set('headline',headline);
  document.getElementById('retry-mini-result').onclick=retry;
  document.getElementById('share-mini-result').onclick=async()=>{try{if(navigator.share)await navigator.share({title:'چی میشه؟',text:shareText,url:shareUrl.toString()});else{await navigator.clipboard.writeText(shareText+' '+shareUrl.toString());document.getElementById('share-mini-result').innerHTML=iconImg('copy')+' کپی شد'}}catch(e){if(e.name!=='AbortError')window.prompt('نتیجه را کپی کن:',shareText+' '+shareUrl.toString())}};
 }
 function renderReaction(){
  let phase='intro',round=0,startedAt=0,results=[],waitTimer=null;
  root.innerHTML=`<span class="eyebrow">تست سرعت واکنش</span><h1>چقدر سریع واکنش نشون می‌دی؟</h1><p class="result-copy">سه بار منتظر تغییر رنگ بمان. به‌محض سبز شدن دکمه، سریع کلیک کن. کلیک زودهنگام یعنی خطا!</p><div class="skill-stage"><div class="skill-status" id="reaction-status">برای شروع آماده‌ای؟</div><button class="reaction-target" id="reaction-target" disabled>منتظر شروع</button><div class="skill-meta">۳ دور آزمایش · ثبت میانگین زمان واکنش</div></div><div class="share-actions"><button class="btn btn-primary" id="reaction-start">${iconImg('play--v1')} شروع تست</button></div>`;
  const target=root.querySelector('#reaction-target'),status=root.querySelector('#reaction-status'),start=root.querySelector('#reaction-start');
  const begin=()=>{phase='waiting';target.disabled=false;target.className='reaction-target is-waiting';target.textContent='صبر کن...';status.textContent='وقتی سبز شد، سریع کلیک کن';start.disabled=true;waitTimer=setTimeout(()=>{phase='ready';startedAt=performance.now();target.disabled=false;target.className='reaction-target is-ready';target.textContent='الان کلیک کن!';status.textContent='همین حالا!'},1300+Math.random()*2200)};
  start.onclick=()=>{round=0;results=[];start.hidden=true;begin()};
  target.onclick=()=>{if(phase==='waiting'){clearTimeout(waitTimer);phase='intro';renderMiniResult('زودتر از موعد کلیک کردی!','در این تست باید تا سبز شدن دکمه صبر کنی. تمرکز کن و دوباره امتحان کن.','خطای شروع زودهنگام',renderReaction,false);return}if(phase!=='ready')return;const elapsed=Math.round(performance.now()-startedAt);results.push(elapsed);round++;if(round<3){phase='pause';target.disabled=true;target.className='reaction-target';target.textContent='ثبت شد';status.textContent='دور '+faNumber(round)+' از ۳ · '+faNumber(elapsed)+' میلی‌ثانیه';setTimeout(begin,850)}else{const avg=Math.round(results.reduce((a,b)=>a+b,0)/results.length);const rating=avg<220?'واکنش فوق‌العاده سریع':avg<300?'واکنش سریع':avg<380?'واکنش معمولی':'برای سرعت بیشتر تمرین کن';renderMiniResult('آزمایش واکنش تمام شد',`زمان‌های تو: ${results.map(faNumber).join('، ')} میلی‌ثانیه. ${rating}.`,faNumber(avg)+' میلی‌ثانیه میانگین',renderReaction)}};
 }
 function renderMemory(){
  const symbols=['●','◆','▲','■'];let sequence=[],level=3,inputIndex=0,showing=false,flashTimer=null;
  root.innerHTML=`<span class="eyebrow">حافظه دیداری</span><h1>الگو رو به خاطر بسپار</h1><p class="result-copy">ترتیب نمایش شکل‌ها را حفظ کن و بعد همان ترتیب را با دکمه‌ها تکرار کن. هر مرحله یک نشانه سخت‌تر می‌شود.</p><div class="skill-stage"><div class="skill-status" id="memory-status">مرحله ۱ · آماده‌ای؟</div><div class="memory-flash" id="memory-flash">؟</div><div class="memory-pad">${symbols.map((x,i)=>`<button class="memory-key memory-key-${i}" data-memory="${i}" type="button">${x}</button>`).join('')}</div><div class="skill-meta" id="memory-meta">از ۵ مرحله عبور کن</div></div><div class="share-actions"><button class="btn btn-primary" id="memory-start">${iconImg('play--v1')} نمایش الگو</button></div>`;
  const status=root.querySelector('#memory-status'),flash=root.querySelector('#memory-flash'),meta=root.querySelector('#memory-meta'),start=root.querySelector('#memory-start');
  const finish=()=>renderMiniResult('چالش حافظه تمام شد',`تا مرحله ${faNumber(level)} پیش رفتی. ${level>5?'تمام مراحل را با موفقیت رد کردی.':'برای تقویت حافظه دیداری دوباره تلاش کن.'}`,level>5?'هر ۵ مرحله کامل شد':'مرحله '+faNumber(level)+' از ۵',renderMemory);
  const showSequence=()=>{showing=true;inputIndex=0;status.textContent='به ترتیب نگاه کن';let i=0;const step=()=>{if(i>=sequence.length){flash.textContent='؟';showing=false;status.textContent='حالا همان ترتیب را انتخاب کن';return}flash.textContent=symbols[sequence[i]];i++;flashTimer=setTimeout(()=>{flash.textContent='·';flashTimer=setTimeout(step,260)},620)};step()};
  const nextLevel=()=>{if(level>5){finish();return}if(!sequence.length){for(let i=0;i<3;i++)sequence.push(Math.floor(Math.random()*4))}else sequence.push(Math.floor(Math.random()*4));meta.textContent='مرحله '+faNumber(level)+' از ۵ · '+faNumber(sequence.length)+' نشانه';showSequence()};
  start.onclick=()=>{start.hidden=true;sequence=[];level=1;nextLevel()};
  root.querySelectorAll('[data-memory]').forEach(btn=>btn.onclick=()=>{if(showing||!sequence.length)return;const value=Number(btn.dataset.memory);btn.classList.add('is-pressed');setTimeout(()=>btn.classList.remove('is-pressed'),160);if(value!==sequence[inputIndex]){clearTimeout(flashTimer);renderMiniResult('الگو از دست رفت','یک نشانه با ترتیب درست مطابقت نداشت. کمی تمرین کن و دوباره برگرد.','مرحله '+faNumber(level)+' از ۵',renderMemory,false);return}inputIndex++;if(inputIndex===sequence.length){level++;status.textContent='درست بود! مرحله بعدی...';setTimeout(nextLevel,650)}});
 }
 function renderMathSprint(){
  let seconds=60,score=0,answered=0,current=null,timer=null,started=false;
  root.innerHTML=`<span class="eyebrow">محاسبه سرعتی</span><h1>۶۰ ثانیه، تا می‌تونی حل کن!</h1><p class="result-copy">هر مسئله را سریع و دقیق حل کن. جواب درست امتیاز می‌گیرد؛ با هر پاسخ، مسئله بعدی می‌آید.</p><div class="skill-stage"><div class="math-topline"><span>زمان باقی‌مانده</span><strong id="math-clock">۰۱:۰۰</strong><span>امتیاز: <b id="math-score">۰</b></span></div><div class="math-problem" id="math-problem">آماده‌ای؟</div><form id="math-form" class="math-form"><input id="math-answer" type="number" inputmode="numeric" placeholder="جواب" autocomplete="off" disabled><button class="btn btn-primary" type="submit" disabled>ثبت جواب</button></form><div class="skill-meta" id="math-feedback">با شروع بازی، زمان‌سنج فعال می‌شود.</div></div><div class="share-actions"><button class="btn btn-primary" id="math-start">${iconImg('play--v1')} شروع چالش</button></div>`;
  const clock=root.querySelector('#math-clock'),scoreNode=root.querySelector('#math-score'),problem=root.querySelector('#math-problem'),form=root.querySelector('#math-form'),input=root.querySelector('#math-answer'),submit=form.querySelector('button'),feedback=root.querySelector('#math-feedback'),start=root.querySelector('#math-start');
  const newQuestion=()=>{const ops=['+','−','×'];const op=ops[Math.floor(Math.random()*ops.length)];let a=2+Math.floor(Math.random()*19),b=2+Math.floor(Math.random()*19);if(op==='−'&&b>a)[a,b]=[b,a];current={a,b,op,answer:op==='+'?a+b:op==='−'?a-b:a*b};problem.textContent=a+' '+op+' '+b+' = ؟';input.value='';input.focus()};
  const finish=()=>{clearInterval(timer);renderMiniResult('زمان چالش تمام شد',`از ${faNumber(answered)} مسئله، ${faNumber(score)} پاسخ درست ثبت کردی. دقت: ${faNumber(Math.round(score/Math.max(1,answered)*100))} درصد.`,faNumber(score)+' پاسخ درست',renderMathSprint)};
  const tick=()=>{seconds--;clock.textContent='۰۰:'+String(seconds).padStart(2,'0').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);if(seconds<=0)finish()};
  start.onclick=()=>{if(started)return;started=true;start.hidden=true;input.disabled=false;submit.disabled=false;newQuestion();timer=setInterval(tick,1000);input.focus()};
  form.onsubmit=e=>{e.preventDefault();if(!started||seconds<=0||input.value.trim()==='')return;answered++;if(Number(input.value)===current.answer){score++;scoreNode.textContent=faNumber(score);feedback.textContent='درست بود! مسئله بعدی';feedback.className='skill-meta is-correct'}else{feedback.textContent='این بار درست نبود. ادامه بده!';feedback.className='skill-meta is-wrong'}newQuestion()};
 }
 function startCurrentGame(){if(game.type==='poll')renderPoll();else if(game.type==='reaction')renderReaction();else if(game.type==='memory')renderMemory();else if(game.type==='math')renderMathSprint();else renderQuestion()}

 fetch('/data/games.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  gameList=data.games||[];
  game=gameList.find(g=>g.id===id);
  if(!game){root.innerHTML='<div class="error-box"><h1>این بازی پیدا نشد!</h1><a class="text-link" href="/">برگشت به بازی‌ها ←</a></div>';return}
  document.title=game.title+' | چی میشه؟';
  const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=game.description;
 function renderSharedResult(){
  const sharedTitle=safeParam('title');const sharedDescription=safeParam('desc',260);const sharedType=safeParam('type',24);const sharedChoice=safeParam('choice',100);const sharedHeadline=safeParam('headline',100);
  const score=Number(params.get('score'));const max=Number(params.get('max'));
  const summary=sharedType==='poll'?(sharedChoice?'انتخاب: '+sharedChoice:'نتیجه یک انتخاب'):sharedType==='challenge'?(sharedHeadline||'نتیجه چالش'):(Number.isFinite(score)&&Number.isFinite(max)&&max>0&&score>=0&&score<=max?faNumber(score)+' از '+faNumber(max):'نتیجه بازی');
  const cleanUrl=new URL(location.href);['shared','title','desc','type','score','max','headline'].forEach(key=>cleanUrl.searchParams.delete(key));
  root.innerHTML='<div class="shared-result"><div class="shared-result-head">'+iconImg('trophy--v1')+'<span class="eyebrow">نتیجه‌ای که به اشتراک گذاشته شده</span></div><h1>'+esc(sharedTitle||titleFor())+'</h1><div class="shared-score">'+esc(summary)+'</div><p class="result-copy">'+esc(sharedDescription||'این نتیجه از طرف یکی از دوستانت به اشتراک گذاشته شده است.')+'</p><p class="shared-note">این نتیجه توسط فرستنده وارد شده و به‌صورت آنلاین تأیید نشده است.</p><div class="share-actions"><button class="btn btn-primary" id="play-shared">'+iconImg('play--v1')+' منم بازی می‌کنم</button><button class="btn secondary-btn" id="copy-challenge">'+iconImg('copy')+' کپی لینک بازی</button></div></div>';
  document.getElementById('play-shared').onclick=()=>{history.replaceState({},'',cleanUrl);params.delete('shared');index=0;answers=[];startCurrentGame()};
  document.getElementById('copy-challenge').onclick=async()=>{try{await navigator.clipboard.writeText(cleanUrl.toString());document.getElementById('copy-challenge').innerHTML=iconImg('copy')+' لینک کپی شد'}catch(_){window.prompt('لینک بازی:',cleanUrl.toString())}};
 }
  if(params.get('shared')==='1')renderSharedResult();else startCurrentGame();
 }).catch(()=>{root.innerHTML='<p class="error-box">بارگذاری بازی با مشکل روبه‌رو شد. دوباره تلاش کن.</p>'});
 function renderPoll(){
  const q=game.questions[0];let chosen=null;
  root.innerHTML=`<span class="eyebrow">نظرسنجی سرگرم‌کننده</span><h1>${esc(q.question)}</h1><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-poll="${i}">${esc(a.text)}</button>`).join('')}</div><button class="btn btn-primary game-next" id="poll-submit" disabled>ثبت انتخاب</button><p class="poll-note">${esc(q.explanation||'')}</p>`;
  root.querySelectorAll('[data-poll]').forEach(b=>b.onclick=()=>{chosen=Number(b.dataset.poll);root.querySelectorAll('[data-poll]').forEach(x=>x.classList.toggle('selected',x===b));document.getElementById('poll-submit').disabled=false});
  document.getElementById('poll-submit').onclick=()=>{if(chosen===null)return;completeDailyChallenge();const choice=q.answers[chosen].text;const heading='انتخابت ثبت شد!';const description='من این گزینه رو انتخاب کردم. تو کدوم رو انتخاب می‌کنی؟';const shareUrl=new URL(location.href);shareUrl.searchParams.set('shared','1');shareUrl.searchParams.set('title',heading);shareUrl.searchParams.set('desc',description);shareUrl.searchParams.set('type','poll');shareUrl.searchParams.set('choice',choice);root.innerHTML=`<div class="result-mark">${iconImg('trophy--v1')}</div><span class="eyebrow">انتخاب تو</span><h1>${heading}</h1><div class="result-highlight"><span>انتخاب تو</span><strong>${esc(choice)}</strong></div><p class="result-copy">${description}</p><p class="shared-note">رأی‌گیری آنلاین هنوز فعال نیست؛ این انتخاب فقط در نتیجه اشتراک‌گذاری‌شده نمایش داده می‌شود.</p><div class="share-actions"><button class="btn btn-primary" id="share-poll">${iconImg('share')} اشتراک‌گذاری نتیجه</button><button class="btn secondary-btn" id="copy-poll">${iconImg('copy')} کپی لینک نتیجه</button><button class="btn secondary-btn" id="retry-poll">${iconImg('restart')} دوباره انتخاب می‌کنم</button><a class="btn secondary-btn" href="${esc(nextGameHref())}">${iconImg('shuffle')} یه بازی دیگه</a></div>`;document.getElementById('share-poll').onclick=async()=>{try{if(navigator.share)await navigator.share({title:'چی میشه؟',text:'من در «'+titleFor()+'» انتخاب کردم: '+choice,url:shareUrl.toString()});else{await navigator.clipboard.writeText(shareUrl.toString());document.getElementById('share-poll').innerHTML=iconImg('copy')+' لینک کپی شد'}}catch(_){window.prompt('لینک نتیجه را کپی کن:',shareUrl.toString())}};document.getElementById('copy-poll').onclick=async()=>{try{await navigator.clipboard.writeText(shareUrl.toString());document.getElementById('copy-poll').innerHTML=iconImg('copy')+' لینک کپی شد'}catch(_){window.prompt('لینک نتیجه را کپی کن:',shareUrl.toString())}};document.getElementById('retry-poll').onclick=()=>renderPoll()};
 }
})();