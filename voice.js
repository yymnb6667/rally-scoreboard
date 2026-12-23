'use strict'
// voice.wav: edited Audio-CMN syllables by Chen Wang & Hugo Pierre Lopez (2015).
// https://github.com/hugolpz/audio-cmn/ · https://creativecommons.org/licenses/by-sa/4.0/
// Trimmed, tempo/level adjusted, joined. The recording remains CC BY-SA 4.0.
const ScoreVoice=(()=>{
  const words='零一二三四五六七八九十百比'
  // Boundaries in the mono 22050 Hz recording, before Web Audio resampling.
  const cuts=[0,8343,15274,21435,29393,36708,42997,50040,57511,64257,72474,78525,85512,92386]
  let bank,source,utterance,turn=0
  function number(n){
    if(n<10)return words[n]
    const h=Math.floor(n/100),t=Math.floor(n/10)%10,u=n%10
    let text=h?words[h]+'百':''
    if(t)text+=(t===1&&!h?'':words[t])+'十'
    else if(u)text+='零'
    return text+(u?words[u]:'')
  }
  async function load(ctx){
    const r=await fetch('./voice.wav')
    if(!r.ok)throw Error('voice.wav')
    return ctx.decodeAudioData(await r.arrayBuffer())
  }
  function prepare(ctx){
    if(!bank)bank=load(ctx).catch(()=>{bank=null;return null})
    return bank
  }
  function stop(){
    turn++
    if(source){source.stop();source=null}
    if(utterance){utterance=null;window.speechSynthesis.cancel()}
  }
  function systemVoice(text,failed){
    try{
      const message=new SpeechSynthesisUtterance(text)
      message.lang='zh-CN'
      const voice=window.speechSynthesis.getVoices().find(v=>v.localService && /^zh[-_](CN|Hans)/i.test(v.lang))
      if(voice)message.voice=voice
      message.onend=()=>{if(utterance===message)utterance=null}
      message.onerror=()=>{if(utterance===message){utterance=null;failed()}}
      utterance=message
      window.speechSynthesis.speak(message)
    }catch{utterance=null;failed()}
  }
  async function play(ctx,scores,failed){
    stop()
    const id=turn,text=scores.map(number).join('比')
    if(!ctx||ctx.state==='closed')return systemVoice(text,failed)
    try{
      const recording=await prepare(ctx)
      if(turn!==id)return
      if(!recording)return systemVoice(text,failed)
      const samples=recording.getChannelData(0)
      const offset=i=>Math.round(cuts[i]*recording.sampleRate/22050)
      const parts=Array.from(text,ch=>{
        const i=words.indexOf(ch)
        return samples.subarray(offset(i),offset(i+1))
      })
      // Play one short buffer so taps cannot leave old syllables queued.
      const clip=ctx.createBuffer(1,parts.reduce((n,p)=>n+p.length,0),recording.sampleRate)
      let pos=0
      for(const part of parts){clip.getChannelData(0).set(part,pos);pos+=part.length}
      const node=ctx.createBufferSource()
      node.buffer=clip
      node.connect(ctx.destination)
      node.onended=()=>{node.disconnect();if(source===node)source=null}
      node.start()
      source=node
    }catch{if(turn===id)systemVoice(text,failed)}
  }
  return {play,stop,prepare}
})()
