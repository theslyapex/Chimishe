(() => {
 const root=document.getElementById('game-root'); if(!root)return;
 const id=new URLSearchParams(location.search).get('id') || root.dataset.gameId;
 let game=null,index=0,answers=[],selected=null;
 const params=new URLSearchParams(location.search);
 const dailyMode=params.get('daily')==='1';
 const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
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
 function renderQuestion(){
  const q=game.questions[index];selected=null;
  root.innerHTML=`<div class="game-meta"><span>${esc(titleFor())}</span><span>سؤال ${index+1} از ${game.questions.length}</span></div><div class="progress"><span style="width:${(index/game.questions.length)*100}%"></span></div><h1>${esc(q.question)}</h1><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-answer="${i}">${esc(a.text)}</button>`).join('')}</div><button class="btn btn-primary game-next" disabled>ادامه ←</button>`;
  root.querySelectorAll('[data-answer]').forEach(btn=>btn.addEventListener('click',()=>{
   selected=Number(btn.dataset.answer);root.querySelectorAll('[data-answer]').forEach(b=>b.classList.toggle('selected',b===btn));root.querySelector('.game-next').disabled=false;
  }));
  root.querySelector('.game-next').addEventListener('click',()=>{if(selected===null)return;answers.push(selected);if(index<game.questions.length-1){index++;renderQuestion()}else renderResult()});
 }
 function renderResult(){
  const correct=game.questions.reduce((n,q,i)=>n+(q.answers[answers[i]]?.correct?1:0),0);
  const score=game.type==='personality'?game.questions.reduce((n,q,i)=>n+(q.answers[answers[i]]?.score||0),0):correct;
  const max=game.type==='personality'?game.questions.length*3:game.questions.length;
  const result=game.type==='personality'?(game.results.find(r=>score>=r.min&&score<=r.max)||game.results[0]):null;
  const heading=result?.title||(game.type==='poll'?'انتخابت ثبت شد!':correct===game.questions.length?'عالی بود!':correct>=Math.ceil(game.questions.length/2)?'خوب پیش رفتی!':'یه بار دیگه امتحان کن!');
  const description=result?.description||(game.type==='poll'?'این انتخاب توئه. برای دیدن نتیجه واقعی رأی کاربران، باید رأی‌گیری آنلاین به سرور متصل بشه.':`از ${game.questions.length} سؤال، ${correct} پاسخ درست دادی.`);
  const explanations=game.questions.map((q,i)=>q.explanation?`<div class="result-explain"><b>نکته:</b> ${esc(q.explanation)}</div>`:'').join('');
  completeDailyChallenge();
  root.innerHTML=`<div class="result-mark">✦</div><span class="eyebrow">نتیجه بازی تو</span><h1>${esc(heading)}</h1>${game.type==='knowledge'? `<div class="result-score">${correct} / ${game.questions.length}</div>`:''}<p class="result-copy">${esc(description)}</p>${explanations}<div class="share-actions"><button class="btn btn-primary" id="share-result">اشتراک‌گذاری نتیجه ↗</button><button class="btn secondary-btn" id="retry">دوباره بازی می‌کنم</button></div>`;
  document.getElementById('retry').onclick=()=>{index=0;answers=[];renderQuestion()};
  document.getElementById('share-result').onclick=async()=>{
   const shareText=`من توی «${titleFor()}» شرکت کردم و نتیجه‌ام شد: ${heading}؛ تو هم امتحان کن!`;
   const shareData={title:'چی میشه؟',text:shareText,url:location.href};
   try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareText+' '+location.href);document.getElementById('share-result').textContent='متن کپی شد ✓'}else window.prompt('این متن رو کپی کن:',shareText+' '+location.href)}catch(e){if(e.name!=='AbortError')window.prompt('لینک بازی:',location.href)}
  };
 }
 fetch('/data/games.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  game=(data.games||[]).find(g=>g.id===id);
  if(!game){root.innerHTML='<div class="error-box"><h1>این بازی پیدا نشد!</h1><a class="text-link" href="/">برگشت به بازی‌ها ←</a></div>';return}
  document.title=game.title+' | چی میشه؟';
  const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=game.description;
  if(game.type==='poll')renderPoll();else renderQuestion();
 }).catch(()=>{root.innerHTML='<p class="error-box">بارگذاری بازی با مشکل روبه‌رو شد. دوباره تلاش کن.</p>'});
 function renderPoll(){
  const q=game.questions[0];let chosen=null;
  root.innerHTML=`<span class="eyebrow">نظرسنجی سرگرم‌کننده</span><h1>${esc(q.question)}</h1><div class="answers">${q.answers.map((a,i)=>`<button class="answer-btn" data-poll="${i}">${esc(a.text)}</button>`).join('')}</div><button class="btn btn-primary game-next" id="poll-submit" disabled>ثبت انتخاب</button><p class="poll-note">${esc(q.explanation||'')}</p>`;
  root.querySelectorAll('[data-poll]').forEach(b=>b.onclick=()=>{chosen=Number(b.dataset.poll);root.querySelectorAll('[data-poll]').forEach(x=>x.classList.toggle('selected',x===b));document.getElementById('poll-submit').disabled=false});
  document.getElementById('poll-submit').onclick=()=>{if(chosen===null)return;completeDailyChallenge();root.innerHTML=`<div class="result-mark">✓</div><h1>انتخابت ثبت شد!</h1><p class="result-copy">${esc(q.answers[chosen].text)} رو انتخاب کردی. رأی‌گیری آنلاین هنوز فعال نیست، بنابراین درصدهای نمایشی را نباید آمار واقعی تلقی کرد.</p><button class="btn btn-primary" onclick="location.href='/'">بازی بعدی ←</button>`};
 }
})();