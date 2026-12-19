import {familyNotes,topics} from './familyNotes.js'
import {i} from './views.js'
import './familyGuide.css'

const number=no=>String(no).padStart(2,'0')

export function article({no,title,headline,background,origin,sources}){
  return `<div class="fg-kicker">${topics[Math.floor((no-1)/10)]} · ${number(no)}</div>
    <h3>${title}</h3>
    <div class="fg-headline">${headline}</div>
    ${background.split('\n').map(line=>`<p>${line}</p>`).join('')}
    <details><summary>延伸阅读</summary>
      <div>${origin}</div>
      ${sources.map(([name,url])=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${name} ↗</a>`).join('')}
    </details>`
}

// Open above the existing rules. The native dialog restores focus and
// leaves the level, the rule text and the player's last selection in place.
export function openFamilyGuide(host,no){
  const dialog=document.createElement('dialog')
  dialog.className='fg-dialog'+(no?' fg-single':'')
  dialog.setAttribute('aria-label','家长读本')
  const index=no?'':topics.map((topic,k)=>`<section><h4>${topic}</h4>${familyNotes.slice(10*k,10*k+10).map(note=>
    `<button type="button" data-no="${note.no}"><small>${number(note.no)}</small>${note.title}</button>`).join('')}</section>`).join('')
  dialog.innerHTML=`<div class="fg-head">${i('book')}家长读本
      ${no?'':'<small>80 个游戏</small>'}
      <button type="button" class="fg-close" aria-label="${no?'返回本关说明':'关闭家长读本'}">${no?'返回规则':i('close')}</button>
    </div>
    <div class="fg-body">
      ${no?'':`<aside><label><span>按名称、编号或关键词查找</span><input type="search" placeholder="搜游戏或故事" maxlength="32" autocomplete="off"></label>
        <div class="fg-index" role="navigation" aria-label="图鉴目录">${index}</div></aside>`}
      <article tabindex="0" aria-live="polite"></article>
    </div>`
  host.append(dialog)
  const page=dialog.querySelector('article')
  function select(n){
    dialog.querySelector('[aria-current]')?.removeAttribute('aria-current')
    const active=dialog.querySelector('[data-no="'+n+'"]')
    active?.setAttribute('aria-current','true')
    active?.scrollIntoView({block:'nearest'})
    page.innerHTML=article(familyNotes[n-1])
    page.scrollTop=0
  }
  if(!no){
    const search=dialog.querySelector('input'),nav=dialog.querySelector('.fg-index')
    search.addEventListener('input',()=>{
      const q=search.value.trim().toLowerCase()
      const numeric=/^\d+$/.test(q)
      let preferred
      for(const node of nav.querySelectorAll('button')){
        const info=familyNotes[node.dataset.no-1]
        const direct=number(info.no).includes(q)||info.title.toLowerCase().includes(q)
        if(direct&&!preferred)preferred=node
        const inStory=!numeric&&[info.origin,info.skill,info.headline,info.background].some(s=>s.toLowerCase().includes(q))
        node.hidden=!direct&&!inStory
      }
      for(const section of nav.children)section.hidden=!section.querySelector('button:not([hidden])')
      nav.scrollTop=0
      const match=preferred||nav.querySelector('button:not([hidden])')
      if(match)select(Number(match.dataset.no))
      else page.textContent='没有找到这款游戏，试试别的名称或编号。'
    })
    nav.addEventListener('click',ev=>{
      const btn=ev.target.closest('[data-no]')
      if(btn)select(Number(btn.dataset.no))
    })
  }
  dialog.querySelector('.fg-close').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  })
  select(no||1)
  dialog.showModal()
}
