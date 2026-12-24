const Artwork = (() => {
  const paths={
    timer:'<circle cx="12" cy="14" r="8.4"/><path d="M10 2h4m-2 0v3m0 9 3.2-4M18.4 7.8l1.8-2"/>',
    history:'<path d="M3 4v5h5M3.4 8.6a9.3 9.3 0 1 1 .1 7M12 7v5l3.6 2.4"/>',
    settings:'<path d="M9.4 3.6 10 2h4l.6 1.6a2.8 2.8 0 0 0 3.2 1.9l1.8-.3 2 3.5L20.4 10a3 3 0 0 0 0 4l1.2 1.3-2 3.5-1.8-.3a2.8 2.8 0 0 0-3.2 1.9L14 22h-4l-.6-1.6a2.8 2.8 0 0 0-3.2-1.9l-1.8.3-2-3.5L3.6 14a3 3 0 0 0 0-4L2.4 8.7l2-3.5 1.8.3a2.8 2.8 0 0 0 3.2-1.9Z"/><circle cx="12" cy="12" r="3.4"/>',
    expand:'<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1v-5"/>',
    collapse:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
    sound:'<path d="M3 8.7h4L12 4v16l-5-4.7H3zM15.8 8a5.6 5.6 0 0 1 0 8m2.8-11a9.6 9.6 0 0 1 0 14"/>',
    mute:'<path d="M3 8.7h4L12 4v16l-5-4.7H3zM16 9l6 6m0-6-6 6"/>',
    swap:'<path d="M3 7.5h17l-4.5-4.4M21 16.5H4l4.5 4.4"/>',
    undo:'<path d="M9 5 3 11l6 6M4 11h9c5.3 0 8 2.8 8 8"/>',
    reset:'<path d="M3.4 10a8.9 8.9 0 1 1 .3 5M3 4v6h6"/>',
    flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
    play:'<path fill="currentColor" stroke="none" d="M6.7 4.8Q6.7 2.7 8.6 3.8L20 10.9q1.7 1.1 0 2.2l-11.4 7.1q-1.9 1.1-1.9-1Z"/>',
    pause:'<path stroke-width="4.8" d="M8 5v14m8-14v14"/>',
    edit:'<path d="m4 15.5 12-12a2.4 2.4 0 0 1 3.4 0l1.1 1.1a2.4 2.4 0 0 1 0 3.4l-12 12L3 21zM14 5.5l4.5 4.5"/>',
    plus:'<path d="M4 12h16M12 4v16"/>',
    minus:'<path d="M4 12h16"/>',
    cross:'<path d="m6 6 12 12M18 6 6 18"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    check:'<path d="m3.5 12 5.6 5.6L20.5 6"/>',
    badminton:'<g transform="rotate(40 12 12)"><path d="M8.1 15.6 4.6 4Q6.4.7 9.5 3 12 .8 14.5 3q3.1-2.3 4.9 1l-3.5 11.6v2.2a3.9 3.9 0 0 1-7.8 0zM8.1 15.5h7.8M9.5 3l1.3 12m3.7-12-1.3 12M6.9 11.2h10.2"/></g>',
    ping:'<path d="M6.8 14.4a8 8 0 1 1 2.8 2.8l-3.8 4a2 2 0 1 1-2.9-2.9ZM6 13l5 5"/><circle cx="19.5" cy="19.5" r="2.4"/>',
    volley:'<circle cx="12" cy="12" r="10"/><path d="M12 12Q8 6 12 2M12 12Q19 11 21 16M12 12Q9 18 3 16M6 4q-2 5 2 12m7-13q-1.6 3 0 9M6 20q6 0 10-8"/>',
    basket:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2v20M5 5q6 7 0 14M19 5q-6 7 0 14"/>',
    soccer:'<circle cx="12" cy="12" r="10"/><path d="m12 7 5 4-2 5H9l-2-5zm0 0V2m5 9 4.5-2M7 11 2.5 9M9 16l-3 4m9-4 3 4"/>',
    custom:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M7 3v4m10-4v4m-5 1v9M6 12h2m8 0h2"/>',
    trophy:'<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2c0 5 1.2 7 5 7m11-7h4c0 5-1.2 7-5 7m-5 3v6m-4 0h8"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"/>',
    share:'<path d="M5 10H3v11h18V10h-2M12 14V2m-4 4 4-4 4 4"/>'
  }
  const icon = name => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
  const badge = i => '<svg class="crest" viewBox="0 0 44 48" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M22 1 42 8v12Q42 36 22 47 2 36 2 20V8Z '+(i===0?'M28.5 7 11.5 26H21l-4.8 14L33 20.3h-9.4Z':'M21 39Q5 32 15 18q-.8 6.5 2 7Q24 17 20 9q10 5 8 15 4-2 3-7 9 17-7 22 5-6-1-12-6 6-2 12Z')+'"/></svg>'
  const digit=[
    'M52 0Q104 0 104 53V107Q104 160 52 160Q0 160 0 107V53Q0 0 52 0ZM52 28Q33 28 33 50V110Q33 132 52 132Q71 132 71 110V50Q71 28 52 28Z',
    'M8 26 45 3H74V157H40V40L8 58Z',
    'M1 54V48Q1 0 52 0Q101 0 101 44Q101 68 77 92L39 128H102V157H0V131L53 76Q68 60 68 46Q68 28 51 28Q33 28 33 48V54Z',
    'M2 48Q2 0 52 0Q100 0 100 42Q100 68 80 77Q104 84 104 113Q104 160 52 160Q0 160 0 109H33Q33 132 52 132Q71 132 71 111Q71 91 50 91H39V65H51Q68 65 68 46Q68 27 51 27Q34 27 34 48Z',
    'M2 98 48 3H91V97H106V124H91V157H60V124H2ZM31 97H60V35Z',
    'M6 3H98V31H35L33 63Q43 53 62 53Q104 53 104 104Q104 160 52 160Q2 160 0 113H33Q34 132 52 132Q71 132 71 106Q71 80 52 80Q38 80 33 94L2 91Z',
    'M103 45H71Q69 27 53 27Q32 27 32 57V69Q42 56 63 56Q104 56 104 105Q104 160 52 160Q0 160 0 103V58Q0 0 53 0Q99 0 103 45ZM52 82Q33 82 33 107Q33 133 52 133Q71 133 71 107Q71 82 52 82Z',
    'M1 3H104V28L49 157H13L67 32H1Z',
    'M52 0Q101 0 101 43Q101 66 82 76Q104 87 104 113Q104 160 52 160Q0 160 0 113Q0 87 22 76Q3 66 3 43Q3 0 52 0ZM52 26Q35 26 35 46Q35 65 52 65Q69 65 69 46Q69 26 52 26ZM52 90Q33 90 33 112Q33 134 52 134Q71 134 71 112Q71 90 52 90Z'
  ]
  digit[9]=digit[6]
  const numberWidth=n=>String(n).split('').reduce((sum,ch)=>sum+(ch==='1'?87:116),-12)
  function numeral(n,width=numberWidth(n)) {
    const parts=String(n).split('')
    let off=0, marks=''
    for(const ch of parts){
      marks+='<path transform="translate('+off+' 0)'+(ch==='9'?'rotate(180 52 80)':'')+'" d="'+digit[ch]+'"/>'
      off+=ch==='1'?87:116
    }
    return '<svg aria-hidden="true" class="num" viewBox="'+((off-12-width)/2)+' 0 '+width+' 160" fill="currentColor" fill-rule="evenodd">'+marks+'</svg>'
  }
  function texture(i){
    const id='d'+i
    return `<svg class="texture" viewBox="0 0 650 650" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="${id}" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="skewX(-12)"><circle cx="5" cy="5" r="1.65" fill="white"/></pattern>
      <linearGradient id="glow${id}" x1="10%" y1="80%" x2="70%" y2="15%"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".52" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient>
      <linearGradient id="fade${id}" x2="1" y2=".75"><stop stop-color="#fff" stop-opacity=".44"/><stop offset=".31" stop-color="#fff" stop-opacity="0"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".36"/></linearGradient>
      <mask id="m${id}"><rect width="650" height="650" fill="url(#fade${id})"/></mask>
    </defs>
    <path fill="url(#glow${id})" d="M0 330 273 0h-50L0 266ZM0 235 196 0H0ZM800 0 260 650H147L687 0ZM652 248 315 650h-30L650 213Z"/>
    <path fill="currentColor" opacity=".093" d="M0 345 292 0h94L0 459ZM0 502 420 0h23L0 529ZM650 185 260 650h390Z"/>
    <path fill="#fff" opacity=".047" d="M0 650v-78L480 0h72L7 650ZM650 274 335 650h135l180-214Z"/>
    <path fill="#fff" fill-opacity=".12" d="M0 388 325 0h2L0 390ZM290 650 650 220v2L292 650Z"/>
    <rect width="650" height="650" opacity=".66" fill="url(#${id})" mask="url(#m${id})"/>
    </svg>`
  }
  return {icon,badge,numeral,numberWidth,texture}
})()
