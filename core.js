/* Scoring model. Team identity is independent of the side of the screen. */
const Rally = (() => {
  const sports = {
    badminton: { name:'羽毛球', best:3, target:21, lead:2, cap:30 },
    ping: { name:'乒乓球', best:5, target:11, lead:2 },
    volley: { name:'排球', best:5, target:25, lead:2 },
    basket: { name:'篮球', periods:4, minutes:10 },
    soccer: { name:'足球', periods:2, minutes:45 },
    custom: { name:'自定义', best:1, target:0, lead:1 }
  }
  const preset = sport => ({sport,...sports[sport]})
  const fresh = (rule=preset('badminton'), names=['蓝队','红队']) => ({
    rule:{...rule}, names:[...names], flip:false, first:0, points:[], frames:[],
    elapsed:0, since:null, auto:true, done:false
  })
  const timed = m => !!m.rule.periods
  const sets = m => !!m.rule.target
  const serve = m => !timed(m) && m.rule.sport !== 'custom'
  const dirty = m => !!(m.points.length || m.frames.length || m.since !== null || m.elapsed)
  const number = m => m.frames.length+1
  const need = m => Math.floor(m.rule.best / 2) + 1
  const target = m => m.rule.sport === 'volley' && number(m) === m.rule.best && number(m)>1 ? 15 : m.rule.target
  function period(m) {
    if (!timed(m)) return sets(m) ? '第 '+number(m)+' 局' : '自由计分'
    if (number(m) > m.rule.periods) return '加时 '+(number(m) - m.rule.periods)
    if (m.rule.sport === 'soccer' && m.rule.periods === 2) return number(m)===1 ? '上半场':'下半场'
    return '第 '+number(m)+' 节'
  }
  function formatRule(r) {
    if (r.periods) return r.periods+(r.sport==='soccer'?' 个半场':' 节')+' · 每'+(r.sport==='soccer'?'半场':'节')+' '+r.minutes+' 分钟'
    if (!r.target) return '不限分数 · 手动结束'
    return ({1:'一局定胜负',3:'三局两胜',5:'五局三胜',7:'七局四胜'})[r.best]+' · '+r.target+' 分制'
  }
  function sums(m) {
    const total=[0,0]
    for(const p of m.points) if(p[0]>=0) total[p[0]]+=p[1]
    return total
  }
  function score(m) {
    const total=sums(m)
    if(timed(m)) for(const f of m.frames) {total[0]+=f.score[0]; total[1]+=f.score[1]}
    return total
  }
  function winner(m, s=score(m)) {
    if(!sets(m)) return null
    const side = s[0]>s[1] ? 0:1
    return ((s[side] >= target(m) && s[side]-s[1-side] >= m.rule.lead) ||
      (m.rule.cap && s[side] >= m.rule.cap)) ? side : null
  }
  function wins(m, current=true) {
    const w=[0,0]
    for(const frame of m.frames) if(frame.winner!=null) w[frame.winner]++
    const side=winner(m)
    if(current && side!==null) w[side]++
    return w
  }
  const over = m => sets(m) && Math.max(...wins(m)) >= need(m)
  function pointLabel(m) {
    if (!sets(m) || winner(m)!==null || m.done) return ''
    const s=score(m)
    const a=winner(m,[s[0]+1,s[1]]), b=winner(m,[s[0],s[1]+1])
    if (a!==null || b!==null) return wins(m)[a??b]+1>=need(m)?'赛点':'局点'
    if (s[0]===s[1] && s[0]>=target(m)-1) return '平分'
    return ''
  }
  function server(m) {
    if (!serve(m)) return null
    let p = m.first, n=0
    for(const [side, value] of m.points) {
      if(side===-1) {p=value; continue}
      n+=value
      if(m.rule.sport!=='ping') p=side
      else if(n % 2===0 || n>=(m.rule.target-1)*2) p=1-p
    }
    return p
  }
  function limit(m) {
    if(!timed(m)) return Infinity
    return (number(m)>m.rule.periods?(m.rule.sport==='basket'?5:15):m.rule.minutes)*60000
  }
  const elapsed = (m,now=Date.now()) => Math.min(limit(m),m.elapsed + (m.since===null?0:Math.max(0,now-m.since)))
  const shown = (m,now=Date.now()) => m.rule.sport==='basket'?Math.ceil((limit(m)-elapsed(m,now))/1000):Math.floor(elapsed(m,now)/1000)
  function pause(m,now=Date.now()) {m.elapsed=elapsed(m,now);m.since=null}
  function play(m,now=Date.now()){
    if(!m.done && winner(m)===null && m.since===null && m.elapsed<limit(m)){
      m.since=now; m.auto=false
    }
  }
  function setServer(m,i) {
    if (!serve(m) || m.done || winner(m)!==null || server(m)===i) return false
    if (!m.points.length) m.first=i
    else m.points.push([-1,i])
    return true
  }
  function point(m,i,delta,now=Date.now()) {
    if(m.done || winner(m)!==null || ![0,1].includes(i)) return false
    if(delta===-1) {
      let j=m.points.length-1
      while(j>=0 && m.points[j][0]!==i) j--
      if (j<0) return false
      if (--m.points[j][1]===0) m.points.splice(j,1)
    } else {
      if(![1,2,3].includes(delta) || score(m)[i]+delta>999) return false
      m.points.push([i,delta])
      if(m.auto && !timed(m)) play(m,now)
    }
    if(winner(m)!==null) pause(m,now)
    return true
  }
  function frame(m) {
    return {label:period(m),score:sums(m),winner:winner(m),first:m.first,ms:elapsed(m)}
  }
  function advance(m,swap=true) {
    if(m.done || (!timed(m) && (winner(m)===null || over(m)))) return false
    pause(m)
    const f=frame(m)
    m.frames.push(f)
    m.first=m.rule.sport==='badminton' ? f.winner : 1-m.first
    m.points=[]
    if(swap) m.flip=!m.flip
    if(timed(m)) m.elapsed=0
    m.auto=true
    return true
  }
  function result(m) {
    const scores=sets(m)&&m.rule.best>1 ? wins(m) : score(m)
    return {names:[...m.names],rule:{...m.rule},date:Date.now(),scores,
      frames:[...m.frames,frame(m)],complete:over(m),
      duration:elapsed(m)+(timed(m)?m.frames.reduce((v,f)=>v+f.ms,0):0)}
  }
  return {sports,preset,fresh,timed,sets,serve,dirty,number,need,target,period,formatRule,sums,score,winner,wins,over,pointLabel,server,limit,elapsed,shown,pause,play,setServer,point,frame,advance,result}
})()
if(typeof module!=='undefined' && module.exports) module.exports=Rally

