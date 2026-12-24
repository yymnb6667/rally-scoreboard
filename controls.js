'use strict'
function selectRule(id,label,value,choices){
  return `<label class="row">${label}<select id="${id}">${Object.entries(choices).map(([n,text])=>'<option value="'+n+'" '+(n==value?'selected':'')+'>'+text+'</option>').join('')}</select></label>`
}
function numberRule(id,label,value,max,min=1){
  return `<label class="row">${label}<input inputmode="numeric" type="number" required id="${id}" min="${min}" max="${max}" value="${value}"></label>`
}
function rules(sport) {
  temp=sport===m.rule.sport?{...m.rule}:R.preset(sport)
  const r=temp, custom=sport==='custom'
  const chooseBest=selectRule('best','赛制',r.best,{1:'一局定胜负',3:'三局两胜',5:'五局三胜',7:'七局四胜'})
  const texts={
    badminton:'每球得分，胜方发球。要领先 2 分，21 分制封顶 30 分，15 分制封顶 21 分。',
    ping:'每局 11 分，领先 2 分获胜。每 2 分换发，10 平后每 1 分换发。',
    volley:'每局 25 分，多局比赛的决胜局 15 分。领先 2 分获胜。可轻点发球标记校正首发方。',
    basket:'每节倒计时，手动开表。轻点底部节次换节，常规时间结束后可增加 5 分钟加时。',
    soccer:'上下半场分别正计时，手动开表。轻点底部半场名称可换场或追加 15 分钟加时。',
    custom:'目标分设为 0 时自由计分，手动结束。目标分可设置为 1 至 999 分。'
  }
  let body=''
  if(r.periods){
    if(sport==='basket')body+=selectRule('periods','比赛节数',r.periods,{1:'1 节',2:'2 节',4:'4 节'})
    body+=numberRule('minutes',sport==='soccer'?'每半场分钟数':'每节分钟数',r.minutes,99)
  }else{
    if(sport==='badminton')body+=selectRule('target','每局分数',r.target,{15:'15 分制',21:'21 分制'})
    if(custom)body+=numberRule('target','目标分数',r.target,999,0)
    body+='<div id="series" '+(custom&&!r.target?'hidden':'')+'>'+chooseBest+(custom?selectRule('lead','获胜分差',r.lead,{1:'1 分',2:'2 分'}):'')+'</div>'
  }
  const playing=R.dirty(m)&&!m.done
  show(r.name+'规则',body+`<p class="hint">${texts[sport]}</p>`+(playing?'<p class="hint">更改规则会开始新比赛，可选择是否保存本场战绩。</p>':'')+confirmButtons('apply',playing?'确认设置':'开始比赛'),'rule')
}
function applyRules(){
  for(const input of $$('.inner input,.inner select')){
    if(!input.reportValidity())return
    temp[input.id]=Number(input.value)
  }
  if(temp.sport==='badminton')temp.cap=temp.target===21?30:21
  if(temp.sport==='custom'&&!temp.target){temp.best=1;temp.lead=1}
  if(JSON.stringify(temp)===JSON.stringify(m.rule)&&!m.done){closeSheet();return}
  if(R.dirty(m) && !m.done){
    show('开始新比赛？','<p>本场比赛将结束，接下来按'+temp.name+'规则重新计分。</p>'+
      confirmButtons('newRule','保存并开始')+btn('discardAndStart','不保存并开始','mainbtn discard'));return
  }
  restart(temp)
}
function editName(i){
  show('修改队名','<input type="text" id="teamName" maxlength="16" autocomplete="off" aria-label="队名" value="'+esc(m.names[i])+'">'+
    pair(btn('close','取消'),btn('saveName','保存','primary','data-i="'+i+'"')),'name')
  $('#teamName').focus();$('#teamName').select()
}
function saveName(i){
  const input=$('#teamName'),v=input.value.trim()
  input.setCustomValidity(!v?'请输入队名':v===m.names[1-i]?'请使用不同的队名':'')
  if(!input.reportValidity())return
  m.names[i]=v;closeSheet();save();render()
}
function editClock(){
  const t=R.shown(m)
  show('调整时间',`<p>按分、秒输入，应用后计时器会暂停。${R.timed(m)?'本节最长 '+(R.limit(m)/60000)+' 分钟。':''}</p>
    <div class="timeEdit"><input aria-label="分钟" type="number" inputmode="numeric" required min="0" max="999" value="${pad(Math.floor(t/60))}" id="minutes">:
    <input aria-label="秒" type="number" inputmode="numeric" required min="0" max="59" value="${pad(t%60)}" id="seconds"></div>
    ${pair(btn('restoreClock','计时复位'),btn('setClock','应用','primary'))}`,'clock')
}
function applyClock(reset) {
  let t=0
  if(!reset){
    const mm=$('#minutes'), ss=$('#seconds')
    if(!mm.reportValidity()||!ss.reportValidity())return
    t=(Number(mm.value)*60+Number(ss.value))*1000
    if(t>R.limit(m)){mm.setCustomValidity('不能超过本节时长');mm.reportValidity();return}
    if(m.rule.sport==='basket')t=R.limit(m)-t
  }
  R.pause(m);remember('clock');m.elapsed=t;m.auto=reset;closeSheet();save();render()
}
function resultBox(rec,includeFrames=true){
  const {scores,rule,names,frames}=rec
  const label=rule.target&&rule.best>1?'<span class="sub">局分</span>':''
  return `<div class="result"><b class="a">${esc(names[0])}</b><span class="center">${label}<span class="scores">${scores[0]} : ${scores[1]}</span></span><b class="b">${esc(names[1])}</b></div>`+
    (includeFrames && (rule.periods || rule.target && rule.best>1) ? frames.map(f=>`<div class="frame"><strong>${f.score[0]}</strong><span>${f.label}</span><strong>${f.score[1]}</strong></div>`).join(''):'')
}
function match(){
  const rec=R.result(m)
  const played=R.number(m), extra=played>=m.rule.periods
  const next=extra?'进入加时':m.rule.sport==='soccer'?'进入下半场':'进入下一节'
  const action=R.timed(m)&&!m.done?btn('beforeNext',next,'mainbtn primary'):''
  show(m.rule.name+' · '+(m.done?'已结束':R.period(m)),resultBox(rec)+
    '<p class="hint center">'+R.formatRule(m.rule)+'</p>'+action+(!m.done?row('rule','调整比赛规则',icon('settings')):''))
}
function finishButtons(back){
  return pair(back,btn('saveFinish','结束并保存','primary'))+
    btn('discardFinish','结束但不保存','mainbtn discard')
}
function roundOver(){
  const k=R.winner(m)
  if(k===null || m.done)return
  const last=R.over(m)
  const won=esc(m.names[k])
  const back=btn('undo','撤销最后一分','',undo.length?'':'disabled')
  show(last?won+' 赢得比赛':won+' 赢得第 '+R.number(m)+' 局',
    resultBox(R.result(m))+
    (last?finishButtons(back):toggle('afterSet','下一局交换场地',prefs.swap)+
      pair(back,btn('advance','开始下一局','primary'))),'roundOver',true)
}
function askFinish(){
  if(m.done){restart();return}
  if(!R.dirty(m)){show('比赛还未开始','<p>轻点任一队的大数字即可加分，也可以重新选择运动项目。</p>'+pair(btn('close','返回计分板'),btn('sports','选择项目','primary')));return}
  show('结束本场比赛？',resultBox(R.result(m))+'<p class="hint">结束后无法修改比分。要将本场加入比赛记录吗？</p>'+
    finishButtons(btn('close','取消')))
}
function advance(){
  const flip=$('#afterSet')?.checked??prefs.swap
  remember('period');undo[undo.length-1].snap.savedTime=R.elapsed(m)
  R.advance(m,flip);closeSheet();save();render()
}
function stamp(rec){
  const d=new Date(rec.date)
  return (d.getMonth()+1)+'月'+d.getDate()+'日 '+pad(d.getHours())+':'+pad(d.getMinutes())
}
let historyScroll=0
function historyList(scroll=0){
  let body=records.map((rec,i)=>`<section class="record">
    <div class="recordTop"><div><h3>${esc(rec.rule.name)}${rec.rule.target&&!rec.complete?' · 提前结束':''}</h3><span class="sub">${stamp(rec)} · ${time(Math.floor(rec.duration/1000))}</span></div>
    <div class="recordActions">${btn('share',icon('share')+'分享','','data-i="'+i+'"')}
    ${btn('askDelete',icon('trash')+'删除','remove','data-i="'+i+'"')}</div></div>
    ${resultBox(rec)}<div class="sub center">${R.formatRule(rec.rule)}</div></section>`).join('')
  if(!body)body='<div class="empty">'+icon('history')+'<h3>还没有比赛记录</h3><p>结束并保存比赛后，战绩会显示在这里。</p></div>'
  show('比赛记录',body+'<p class="sub hint center">最近 60 场 · 仅保存在本机</p>','history')
  sheet.scrollTop=scroll
}
function askDelete(i){
  const rec=records[i]
  if(!rec)return
  historyScroll=sheet.scrollTop
  show('删除这场比赛记录？',
    '<p class="center">'+esc(rec.rule.name)+' · '+stamp(rec)+'</p>'+resultBox(rec)+
    '<p class="hint" id="deleteNote" role="status">仅删除本机上的这条记录，删除后无法恢复。</p>'+
    pair(btn('close','取消'),btn('deleteRecord','确认删除','danger','data-i="'+i+'"')),'deleteRecord')
}
function deleteRecord(i){
  if(active!=='deleteRecord'||!records[i])return
  const [rec]=records.splice(i,1)
  if(!save()){
    records.splice(i,0,rec)
    $('#deleteNote').textContent='删除失败，记录已保留。请检查本机存储后重试。'
    return
  }
  historyList(historyScroll)
}
function dismissSheet(){
  if(active==='deleteRecord')historyList(historyScroll)
  else closeSheet()
}
async function share(i){
  const rec=records[i]
  const text=[rec.rule.name+' · '+stamp(rec),rec.names[0]+' '+rec.scores.join(' : ')+' '+rec.names[1],...rec.frames.map(f=>f.label+'  '+f.score.join(' : ')),'用时 '+time(Math.floor(rec.duration/1000))].join('\n')
  try{
    if(navigator.share){await navigator.share({title:'比赛战绩',text});return}
    await navigator.clipboard.writeText(text)
    $('#sheet [data-act="share"][data-i="'+i+'"]').textContent='已复制'
  }catch(e){
    if(e.name!=='AbortError')show('复制战绩','<textarea readonly style="width:100%;height:180px;font-size:16px;user-select:text">'+esc(text)+'</textarea>'+btn('history','返回记录','mainbtn'))
  }
}
function fullState(){
  const on=document.fullscreenElement||document.webkitFullscreenElement
  html('#fullscreen',icon(on?'collapse':'expand'))
  $('#fullscreen').title=on?'退出全屏':'全屏'
  $('#fullscreen').setAttribute('aria-label',$('#fullscreen').title)
}
async function fullscreen(){
  try{
    if(document.fullscreenElement || document.webkitFullscreenElement){
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    } else {
      const root=document.documentElement
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
    }
  }catch{show('全屏计分','<p>在 iPad 的 Safari 里轻点「共享」，选择「添加到主屏幕」，然后从主屏幕启动计分板。</p>')}
}
function handle(el){
  const act=el.dataset.act,i=Number(el.dataset.i)
  warmAudio()
  switch(act){
    case 'score':point(i,Number(el.dataset.n));break
    case 'close':dismissSheet();break
    case 'undo':closeSheet();revert();break
    case 'reset':show('重置本场比赛？','<p>本场的比分、局数和计时将清零。队名和比赛规则会保留，已保存的历史记录不受影响。</p>'+confirmButtons('clear','确认重置','danger'));break
    case 'clear':restart();break
    case 'swap':m.flip=!m.flip;save();render();break
    case 'serve':remember('serve');R.setServer(m,1-R.server(m));save();render();break
    case 'play':if(m.since===null)R.play(m);else R.pause(m);save();clock();screenLock();break
    case 'clock':editClock();break
    case 'restoreClock':applyClock(true);break
    case 'setClock':applyClock(false);break
    case 'fullscreen':fullscreen();break
    case 'sound':prefs.sound=!prefs.sound;warmAudio();tone();render();save();toast(prefs.sound?'提示音已开启':'提示音已关闭');break
    case 'name':editName(i);break
    case 'saveName':saveName(i);break
    case 'settings':settings();break
    case 'help':help();break
    case 'rule':rules(m.rule.sport);break
    case 'sports':games();break
    case 'choose':rules(el.dataset.k);break
    case 'apply':applyRules();break
    case 'newRule':restart(temp,true);break
    case 'discardAndStart':restart(temp);break
    case 'match':match();break
    case 'history':historyList();break
    case 'askDelete':askDelete(i);break
    case 'deleteRecord':deleteRecord(i);break
    case 'finish':askFinish();break
    case 'saveFinish':finish(true);break
    case 'discardFinish':finish(false);break
    case 'advance':advance();break
    case 'beforeNext':show('结束'+R.period(m)+'？','<p>将保留累计比分，下一节重新计时。</p>'+toggle('afterSet','交换场地',prefs.swap)+confirmButtons('advance','继续'));break
    case 'share':share(i);break
  }
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button[data-act]')
  if(b&&!b.disabled)handle(b)
  else if(event.target===sheet && active!=='roundOver'){
    const r=sheet.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dismissSheet()
  }
})
sheet.addEventListener('cancel',e=>{
  if(active==='roundOver')e.preventDefault()
  else if(active==='deleteRecord'){e.preventDefault();dismissSheet()}
  else active=''
})
sheet.addEventListener('input',e=>{
  const el=e.target
  if(el.setCustomValidity)el.setCustomValidity('')
  if(active==='clock')$('#minutes').setCustomValidity('')
  if(el.id==='target'&&temp.sport==='custom')$('#series').hidden=!Number(el.value)
})
sheet.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='beep'){prefs.sound=el.checked;warmAudio();tone()}
  else if(el.id==='autoSwap')prefs.swap=el.checked
  else if(el.id==='wake'){prefs.awake=el.checked;screenLock()}
  else return
  save();render()
})
document.addEventListener('keydown',e=>{
  if(e.isComposing || e.repeat)return
  if(sheet.open){
    if(e.key==='Enter' && e.target.id==='teamName'){e.preventDefault();$('#sheet [data-act="saveName"]').click()}
    return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();warmAudio();point(+(m.flip!==(e.key==='ArrowRight')),1)}
  if(e.key==='z')revert()
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){clock();screenLock()}})
document.addEventListener('fullscreenchange',fullState)
document.addEventListener('webkitfullscreenchange',fullState)
setup();render();roundOver();screenLock()
if(!storeOK)toast('浏览器存储不可用，请勿刷新')
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
