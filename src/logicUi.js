import {catalog} from './logicHall.js'
import {openFamilyGuide} from './familyGuide.js'
import {cleared} from './logicRecords.js'
import {button,ib,i} from './views.js'
import {say,hush,captionText} from './sound.js'
import './logicUi.css'

const labels={new:'未玩',tried:'试过',passed:'通过',perfect:'最佳'}
function badge(status){
  const symbol=status==='perfect'?i('star'):status==='passed'?i('check'):''
  return '<span class="lg-badge '+status+'" aria-hidden="true">'+symbol+'</span>'
}
export function legend(){
  return '<span class="lg-legend">'+Object.keys(labels).map(k=>'<span>'+badge(k)+labels[k]+'</span>').join('')+'</span>'
}
export function levelButton(book,j,current,action,title='',description=title,unit='次'){
  const status=book.status(j),row=book.rows[j]
  const result=!cleared(row)?'':row.points!==undefined?'，得'+row.points+(unit==='次'?'分':unit)+'，最佳'+row.best:'，用'+row.moves+unit+'，最佳'+row.best+unit
  return button(action+':'+j,'<b>'+(j+1)+badge(status)+'</b>'+(title?'<small>'+title+'</small>':''),
    'lg-level '+status+(j===current?' current':''),'第'+(j+1)+'关，'+description+'，'+labels[status]+result)
}
export function levelGrid(groups,levels,level,book,action,unit){
  return groups.map((title,g)=>'<section><h3>'+title+'</h3><div>'+
    levels.slice(g*4,g*4+4).map(({title},n)=>levelButton(book,g*4+n,level,action,title,title,unit)).join('')+
    '</div></section>').join('')
}

export function score(node,book,j,verb,used,best,won,limit=0,unit='次',started=true){
  if(started)book.record(j,used,best,won)
  showScore(node,verb,used,best,won,unit,limit)
}
export function pointScore(node,book,j,{history,points,optimal,won},verb='得分',unit='分'){
  if(history.length)book.recordPoints(j,points,optimal,won)
  showScore(node,verb,points,optimal,won,unit)
}
function showScore(node,verb,used,best,won,unit,limit){
  const status=won?(used===best?'perfect':'passed'):''
  node.innerHTML='<span>'+verb+' <strong>'+used+'</strong></span> – <span>最佳 <strong>'+best+'</strong></span>'+
    (won?badge(status):limit?'<small>限 '+limit+'</small>':'')
  node.classList.toggle('lg-perfect',status==='perfect')
  node.title=verb+used+unit+'，最佳'+best+unit+(limit?'，上限'+limit+unit:'')+(won?'，'+labels[status]:'')
  node.setAttribute('aria-label',node.title)
}

// One set of sentences drives the speaker, game captions and rule book.
export function ruleReader(host,el){
  const speaker=host.querySelector('header .listen')
  speaker.classList.add('logic-listen')
  speaker.insertAdjacentHTML('beforebegin',ib('ruleBook','book','查看本关说明','lg-book'))
  const book=speaker.previousElementSibling
  book.title='查看本关说明'
  book.setAttribute('aria-haspopup','dialog')
  const name=host.querySelector('h2').textContent
  const popup=document.createElement('dialog')
  popup.className='lg-rules'
  popup.setAttribute('aria-labelledby','lg-rules-title')
  host.append(popup)
  let level,steps,reading=false,captionTimer,original,highlight,afterClose
  function setReading(active){
    reading=active
    const title=active?'停止解说':'播放本关规则'
    speaker.classList.toggle('playing',active)
    speaker.title=title
    speaker.setAttribute('aria-label',title)
    if(popup.open){
      const player=popup.querySelector('.lg-read')
      player.classList.toggle('playing',active)
      player.querySelector('span').textContent=active?'停止解说':'播放规则'
    }
  }
  setReading(false)
  function stop(){
    if(!reading)return
    setReading(false)
    clearTimeout(captionTimer)
    hush()
    if(!popup.open)el('talk').textContent=original
    highlight?.classList.remove('logic-speaking')
  }
  function toggle(){
    if(reading)return stop()
    original=el('talk').textContent
    setReading(true)
    function read(index){
      if(index===steps.length)return stop()
      const {text,target}=steps[index]
      highlight?.classList.remove('logic-speaking')
      if(popup.open){
        highlight=popup.querySelectorAll('li span')[index]
        highlight.scrollIntoView({block:'nearest'})
      }else{
        el('talk').textContent=text
        highlight=target&&el(target)
      }
      highlight?.classList.add('logic-speaking')
      const caption=popup.open?highlight:el('talk')
      say(text,status=>{
        if(!reading)return
        if(status==='cancelled')return stop()
        const delay=status==='unavailable'?Math.max(1800,caption.textContent.length*245):260
        captionTimer=setTimeout(()=>read(index+1),delay)
      },caption)
    }
    read(0)
  }
  function open(onStart){
    stop()
    hush()
    afterClose=onStart
    // Keep related sentences in one short paragraph, but speak and
    // highlight them separately just as we do on the board.
    const paragraphs=[]
    for(const {inline} of steps){
      if(!inline)paragraphs.push([])
      paragraphs.at(-1).push('<span></span>')
    }
    popup.innerHTML='<div class="lg-book-title" id="lg-rules-title">'+i('book')+name+' · 第 '+(level+1)+' 关'+
      button('familyGuide','家长读本','fg-entry')+ib('rulesClose','close','关闭说明','close')+'</div>'+
      '<ol>'+paragraphs.map(parts=>'<li><div>'+parts.join('')+'</div></li>').join('')+'</ol>'+
      '<div class="lg-book-actions">'+button('say',i('speak')+'<span>播放规则</span>','lg-read')+
      button('rulesClose',onStart?'开始游戏':'继续玩','lg-continue')+'</div>'
    popup.querySelectorAll('li span').forEach((node,i)=>{node.textContent=captionText(steps[i].text)})
    popup.showModal()
  }
  function close(){
    stop()
    popup.close()
    popup.replaceChildren()
    book.focus({preventScroll:true})
    afterClose?.()
    afterClose=null
  }
  popup.addEventListener('cancel',event=>{event.preventDefault();close()})
  popup.addEventListener('click',event=>{
    if(event.target!==popup)return
    const r=popup.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close()
  })
  return {
    set(j,lines){level=j;steps=lines},
    set disabled(value){speaker.disabled=book.disabled=value},
    open,
    press(act){
      if(act==='familyGuide'&&popup.open){
        stop()
        openFamilyGuide(host,catalog.find(g=>g.name===name).no)
        return true
      }
      if(act==='say'){toggle();return true}
      if(act==='ruleBook'){open();return true}
      if(act==='rulesClose'){close();return true}
      stop()
      return popup.open
    },
    dispose(){
      stop()
      host.querySelector('.fg-dialog')?.close()
      if(popup.open)popup.close()
      popup.remove()
      hush()
    }
  }
}
