'use strict'
const R=Rally, {icon,badge,numeral,texture}=Artwork
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const html=(s,v)=>{if($(s).innerHTML!==v) $(s).innerHTML=v}
const esc=v=>String(v).replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]))
const pad=n=>String(n).padStart(2,'0')
const time=t=>pad(Math.floor(t/60))+':'+pad(t%60)
const sheet=$('#sheet')
const key='rally-local-1'
// A partial network load must not disable corrections or starting a new match.
const speaker=typeof ScoreVoice==='undefined'
  ? {prepare(){},stop(){},play(ctx,scores,failed){failed()}}
  : ScoreVoice
let m=R.fresh(), records=[], undo=[], prefs={sound:true,voice:true,beep:true,awake:false,swap:true}
let tickId,toastId,lock=null,audio=null,storeOK=true,active='',temp=null
try {
  const stored=JSON.parse(localStorage.getItem(key))
  if(stored && R.sports[stored.game.rule.sport]){
    m=stored.game;records=stored.records;prefs={...prefs,...stored.prefs};undo=stored.undo
  }
} catch {storeOK=false}
function save() {
  const data={game:m,records,prefs,undo}
  try{localStorage.setItem(key,JSON.stringify(data))}
  catch{
    try{localStorage.setItem(key,JSON.stringify({...data,undo:[]}))}
    catch{if(storeOK) toast('存储空间不足，当前比赛仅在本页保留');storeOK=false}
  }
}
function toast(text){
  $('#toast').textContent=text;$('#toast').className='show'
  clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').className='',2150)
}
function warmAudio(){
  if(!prefs.sound) return
  try{
    if(!audio) audio=new (window.AudioContext||window.webkitAudioContext)()
    if(audio.state==='suspended'||audio.state==='interrupted') audio.resume().catch(()=>{})
    if(prefs.voice)speaker.prepare(audio)
  }catch{}
}
function tone(hz=720,length=.085,offset=0){
  if(!prefs.sound || !prefs.beep || !audio) return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+offset
  osc.frequency.value=hz
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.009)
  gain.gain.exponentialRampToValueAtTime(.001,t+length)
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+length+.01)
}
function announce(){
  if(!prefs.sound||!prefs.voice)return
  const scores=R.score(m)
  speaker.play(audio,m.flip?scores.reverse():scores,()=>{
    const msg=!audio&&!window.speechSynthesis?'语音暂不可用，请用 Safari 打开':'语音暂不可用，请联网重开计分板'
    if(sheet.open && $('#voiceInfo'))$('#voiceInfo').textContent=msg
    else toast(msg)
  })
}
function toggleSound(){
  prefs.sound=!prefs.sound
  if(!prefs.sound)speaker.stop()
  else {
    if(!prefs.beep&&!prefs.voice)prefs.voice=prefs.beep=true
    warmAudio();tone()
  }
  save();render()
  toast(!prefs.sound?'已静音':prefs.voice?'语音报分已开启':'提示音已开启')
}
async function screenLock(){
  if(!prefs.awake || m.done){
    if(lock) await lock.release().catch(()=>{})
    lock=null;return
  }
  if(!navigator.wakeLock || lock || document.visibilityState!=='visible')return
  try{
    const token=await navigator.wakeLock.request('screen')
    lock=token;token.addEventListener('release',()=>{if(lock===token)lock=null})
  }catch{if($('#wakeInfo'))$('#wakeInfo').textContent='当前无法保持常亮，请检查低电量模式。'}
}
function clock(){
  let seconds=R.shown(m)
  if(m.since!==null && R.elapsed(m)>=R.limit(m)){
    R.pause(m);save();tone(460,.45);tone(460,.45,.48)
    if(!sheet.open) toast('时间到，点下方节次查看比分')
  }
  const digits=time(seconds)
  if($('#time').textContent!==digits)$('#time').textContent=digits
  const running=m.since!==null
  if($('#play').dataset.state!==String(running)){
    $('#play').innerHTML=icon(running?'pause':'play')
    $('#play').dataset.state=running
    $('#play').setAttribute('aria-label',running?'暂停计时':'开始计时')
    $('#play').title=running?'暂停计时':'开始计时'
  }
  const atEnd=R.elapsed(m)>=R.limit(m)
  $('#clock').classList.toggle('expired',atEnd)
  $('#play').disabled=m.done || R.winner(m)!==null || atEnd
  $('#clock').disabled=m.done
  if(running && !tickId) tickId=setInterval(clock,180)
  if(!running && tickId){clearInterval(tickId);tickId=null}
}
function setup(){
  $$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
  for(const [i,s] of ['#a','#b'].entries()){
    $(s).innerHTML=texture(i)+`<div class="teamhead">
    <button class="name" data-act="name" data-i="${i}" title="修改队名">${badge(i)}<span></span>${icon('edit')}</button>
    <button class="service" title="切换发球方" data-act="serve"></button></div>
    <button class="score" data-act="score" data-i="${i}" data-n="1"></button>
    <div class="points"></div>`
  }
}
function render(bump=-1){
  const score=R.score(m),sum=R.sums(m),w=R.wins(m),srv=R.server(m),end=R.winner(m)!==null
  const sport=m.rule.sport, serving=R.serve(m)
  const width=Math.max(...score.map(Artwork.numberWidth))
  html('#sport',icon(sport)+m.rule.name+icon('down'))
  html('#sound',icon(prefs.sound?'sound':'mute'))
  $('#sound').title=prefs.sound?'静音':'开启声音'
  $('#sound').setAttribute('aria-label',$('#sound').title)
  $('#sound').setAttribute('aria-pressed',String(prefs.sound))
  for(const [i,s] of ['#a','#b'].entries()){
    const team=$(s),name=$(s+' .name'),area=$(s+' .score'),ball=$(s+' .service'),panel=$(s+' .points')
    team.style.order=m.flip?1-i:i
    name.querySelector('span').textContent=m.names[i]
    name.setAttribute('aria-label','修改队名，当前为'+m.names[i])
    name.disabled=m.done
    name.querySelector('.ic').style.display=m.done?'none':''
    const crowned=m.done && (R.sets(m) && m.rule.best>1?w[i]>w[1-i]:score[i]>score[1-i])
    ball.hidden=m.done?!crowned:!serving || srv!==i
    ball.disabled=m.done || end
    ball.innerHTML=m.done?icon('trophy')+'胜方':icon(sport)+'发球'
    ball.setAttribute('aria-label',m.done?'胜方':m.names[i]+'发球，轻点切换')
    if(area.dataset.value!==String(score[i]) || area.dataset.w!==String(width)){
      area.innerHTML=numeral(score[i],width);area.dataset.value=score[i];area.dataset.w=width
    }
    if(i===bump){
      area.classList.remove('bump');void area.offsetWidth;area.classList.add('bump')
    }
    area.disabled=m.done || end || score[i]>=999
    area.setAttribute('aria-label',m.names[i]+' '+score[i]+' 分，轻点加一分')
    const options=sport==='basket'?[-1,1,2,3]:[-1,1]
    if(panel.dataset.sport!==sport){
      panel.innerHTML=options.map(n=>`<button data-act="score" data-i="${i}" data-n="${n}" class="${options.length===4?'multi':''}">${icon(n===-1?'minus':'plus')}${n>0&&options.length===4?n:''}</button>`).join('')
      panel.dataset.sport=sport
    }
    panel.querySelectorAll('button').forEach(b=>{
      const d=Number(b.dataset.n)
      b.disabled=m.done||end||(d<0?sum[i]<1:score[i]+d>999)
      b.setAttribute('aria-label',m.names[i]+(d===-1?'减 1':'加 '+d)+' 分')
    })
  }
  $('#live').textContent=m.names[0]+score[0]+' 分，'+m.names[1]+score[1]+' 分'
  const title=m.done?'比赛结束':R.period(m), tag=R.pointLabel(m)
  const desc=m.rule.sport==='volley' && R.target(m)!==m.rule.target?'决胜局 · 15 分制':R.formatRule(m.rule)
  const tally=i=>R.sets(m)&&m.rule.best>1?`<span class="tally ${i===0?'a':'b'}">${w[i]}</span>`:''
  $('.match').innerHTML=tally(+m.flip)+`<span class="info"><strong>${title}${tag?'<em>'+tag+'</em>':''}</strong><small>${desc}</small></span>`+tally(+!m.flip)
  $('#undo').disabled=m.done || undo.length===0
  $('#reset').disabled=m.done
  $('#finish').innerHTML=m.done?icon('reset')+'再来一场':icon('flag')+'结束比赛'
  clock()
}
function remember(kind){
  const snap={...m,points:m.points.map(p=>[...p]),frames:m.frames.slice()}
  undo.push({kind,snap})
  if(undo.length>60)undo.shift()
}
function revert(){
  if(m.done || !undo.length)return
  speaker.stop()
  const paused=R.winner(m)!==null, {kind,snap}=undo.pop()
  const keep={names:m.names,flip:m.flip}
  if(kind==='period') {
    keep.flip=snap.flip
    if(snap.since!==null){snap.elapsed=snap.savedTime;snap.since=null}
    delete snap.savedTime
  } else if(kind==='clock') {
    snap.since=null
  } else if(!paused && (kind==='serve' || R.dirty(snap) || snap.auto===false)){
    Object.assign(keep,{since:m.since,elapsed:m.elapsed,auto:m.auto})
  } else if(paused && snap.since!==null){
    snap.elapsed=m.elapsed;snap.since=Date.now()
  }
  m={...snap,...keep};save();render();tone(390);if(R.winner(m)!==null)roundOver()
}
function point(i,n){
  remember('point')
  if(!R.point(m,i,n)){undo.pop();return}
  save();render(i);tone(n<0?380:i?680:820)
  if(n>0)announce()
  else speaker.stop()
  if(R.winner(m)!==null){tone(1040,.21,.09);roundOver()}
  else if(m.rule.sport==='badminton' && m.rule.best>1 && R.number(m)===m.rule.best && n===1){
    const s=R.score(m), mid=Math.ceil(m.rule.target/2)
    if(s[i]===mid && s[1-i]<mid)toast('决胜局已到 '+mid+' 分，轻点中间按钮换边')
  }
}
function record(){
  if(!m.done && R.dirty(m)){
    R.pause(m);records.unshift(R.result(m));records=records.slice(0,60)
  }
}
function restart(rule=m.rule,archive=false){
  speaker.stop()
  if(archive)record()
  m=R.fresh(rule,m.names);undo=[];closeSheet();save();render();screenLock()
}
function finish(){
  R.pause(m);record();m.done=true;undo=[];closeSheet();save();render();screenLock()
}
function closeSheet(){if(sheet.open)sheet.close();active=''}
function show(title,body,id='',mandatory=false){
  active=id
  sheet.innerHTML=`<div class="sheetHead"><h2 id="title">${title}</h2>${mandatory?'':'<button class="close" data-act="close" aria-label="关闭">'+icon('cross')+'</button>'}</div><div class="inner">${body}</div>`
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
}
function btn(action,label,cls='',attrs=''){
  return `<button class="${cls}" data-act="${action}" ${attrs}>${label}</button>`
}
const pair=(a,b)=>'<div class="btns">'+a+b+'</div>'
const confirmButtons=(action,label,cls='primary')=>pair(btn('close','取消'),btn(action,label,cls))
function row(action,label,value=''){
  return btn(action,'<span>'+label+'</span><output>'+value+'</output>','row')
}
const toggle=(id,text,on,sub='',disabled=false)=>`<label class="row"><span>${text}${sub?'<span class="sub" id="'+id+'Info">'+sub+'</span>':''}</span><input type="checkbox" id="${id}" ${on?'checked':''} ${disabled?'disabled':''}></label>`
function games(){
  show('选择运动项目','<div class="grid">'+Object.entries(R.sports).map(([k,r])=>btn('choose',icon(k)+r.name,'opt'+(k===m.rule.sport?' on':''),'data-k="'+k+'"')).join('')+'</div>','sports')
}
function settings(){
  const scores=R.score(m)
  show('计分板设置',
    row('rule','比赛规则',m.rule.name+' · '+(m.rule.target?m.rule.target+' 分':R.timed(m)?m.rule.minutes+' 分钟':'自由设置'))+
    toggle('voice','语音报分',prefs.sound&&prefs.voice,'每次得分后，按屏幕顺序播报双方比分。')+
    row('preview','试听当前比分',(m.flip?scores.reverse():scores).join(' 比 ')+' '+icon('sound'))+
    toggle('beep','比赛提示音',prefs.sound&&prefs.beep)+toggle('autoSwap','换局时自动交换场地',prefs.swap)+
    toggle('wake','保持屏幕常亮',prefs.awake,navigator.wakeLock?'比赛结束后自动解除。':'当前环境不支持，请在 iPad 设置中调整自动锁定。',!navigator.wakeLock)+
    row('help','使用说明与离线状态','v1.1.0'),'settings')
  $('#sheet [data-act="preview"]').disabled=!$('#voice').checked
}
function help(){
  const ready=navigator.serviceWorker?.controller
  show('使用说明',`<h3>比赛操作</h3><p class="hint">轻点大数字或加号得分，减号扣 1 分。「撤销」可恢复最近的比分和发球权。轻点队名改名，轻点中间的换边键，双方队名和比分会一起换边。</p>
  <p class="hint">轻点「发球」切换发球方，轻点底部局分查看每局比分或进入下一节。非分节比赛首分自动计时，篮球与足球用顶部播放键开始。轻点时间可校正。</p>
  <h3 class="hint">在 iPad 上使用</h3><p class="hint">在 Safari 的共享菜单中选择「添加到主屏幕」。首次从主屏幕联网打开后，在此确认离线状态。</p>
  <p class="hint">${ready?'离线资源已就绪。':'尚未确认离线缓存，请保持联网。'}${storeOK?'比赛和最近 60 场记录保存在当前浏览器内。清除网站数据会删除记录。':'本地存储不可用，退出后数据可能丢失。'}</p>
  <h3 class="hint">语音报分</h3>
  <p class="hint">默认从左到右报分，上下排列时先报上方。轻点顶部喇叭可同时关闭或恢复报分和提示音。听不到声音时，请调高媒体音量、关闭静音，再到设置中试听。</p>
  <p class="sub hint">报分录音取自 <a href="https://github.com/hugolpz/audio-cmn/" target="_blank" rel="noopener noreferrer">Audio-CMN</a>（Chen Wang、Hugo Pierre Lopez，2015）。经剪辑、调速、音量调整和拼接，录音沿用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> 许可。</p>`)

}
