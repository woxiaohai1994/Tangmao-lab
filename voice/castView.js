const $=id=>document.getElementById(id)
const player=$('player')
let active
export function stopSample(){
  player.pause()
  active?.setAttribute('aria-pressed','false')
  active=null
}
player.onended=stopSample
export function playback(button,src,notice){
  button.hidden=!src
  button.onclick=async()=>{
    const playing=active===button
    stopSample()
    if(playing)return
    active=button
    button.setAttribute('aria-pressed','true')
    player.src=src
    try{await player.play()}catch(e){
      if(active===button){stopSample();notice(e.name==='NotAllowedError'?'录音已就绪，请点试听播放。':'录音无法播放，请检查本机音频')}
    }
  }
}

// §8.6 Shared in-game picker. The trigger stores the value, including an empty default.
export function picker(trigger,title,choices,sample,note='',groupOf){
  const dialog=$('chooser'),options=$('options')
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.setValue=value=>{
    trigger.value=value
    trigger.textContent=choices[value]
    trigger.setAttribute('aria-label',title+'，'+choices[value])
  }
  trigger.onclick=()=>{
    stopSample()
    $('chooseTitle').textContent=title
    options.replaceChildren()
    const groups=$('voiceGroups')
    groups.replaceChildren()
    groups.hidden=!groupOf
    $('sampleNote').hidden=!sample
    $('sampleNote').textContent=note
    options.classList.toggle('engines',!!sample)
    for(const [key,label] of Object.entries(choices)){
      const button=document.createElement('button')
      button.textContent=label
      button.value=key
      button.setAttribute('aria-pressed',String(key===trigger.value))
      button.onclick=()=>{
        dialog.close()
        if(trigger.value===key)return
        trigger.setValue(key)
        trigger.dispatchEvent(new Event('input',{bubbles:true}))
      }
      options.append(button)
      if(sample){
        const listen=document.createElement('button')
        listen.className='listen'
        listen.textContent='试听'
        listen.setAttribute('aria-label','试听 '+label)
        listen.setAttribute('aria-pressed','false')
        sample(listen,key)
        options.append(listen)
      }
    }
    if(groupOf){
      const entries=[...options.querySelectorAll('button:not(.listen)')]
      const labels=new Set(entries.map(b=>groupOf(b.value)))
      for(const label of ['全部',...labels]){
        const filter=document.createElement('button')
        filter.textContent=label
        filter.setAttribute('aria-pressed',String(label==='全部'))
        filter.onclick=()=>{
          if(options.inert)return
          stopSample()
          $('sampleNote').textContent=note
          for(const b of groups.children)b.setAttribute('aria-pressed',String(b===filter))
          for(const b of entries)b.hidden=b.nextElementSibling.hidden=label!=='全部'&&groupOf(b.value)!==label
          options.scrollTop=0
        }
        groups.append(filter)
      }
    }
    dialog.showModal()
    if(groupOf){groups.firstChild.focus();options.scrollTop=0}
    else options.querySelector('[aria-pressed=true]')?.focus()
  }
}
$('chooser').onclose=stopSample
$('dismiss').onclick=()=>$('chooser').close()
$('chooser').onclick=e=>{
  if(e.target!==$('chooser'))return
  const box=e.target.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.target.close()
}
$('options').onkeydown=e=>{
  const buttons=[...$('options').children].filter(b=>!b.hidden)
  const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key]
  if(!step)return
  e.preventDefault()
  buttons[(buttons.indexOf(e.target)+step+buttons.length)%buttons.length].focus()
}
