import {cueParts} from './voiceCues.js'
// Only the published pack is visible in the game. Nothing is sent to a TTS API.
let library
const last=new Map()
// Resolve each cue exactly once. A redraw reuses the previous choice and
// never advances the random sequence. Legacy URL-only packs use the cue text.
export function narrationFor(phrase,parts,preview=false){
  if(!library){
    const data=globalThis.document?.getElementById?.('paw-voices')?.textContent
    if(!data)return null
    try{library=JSON.parse(data)}catch{return null}
  }
  const has=key=>Object.hasOwn(library,key)&&library[key].length
  const groups=has(phrase)?[[phrase]]:parts.map(line=>cueParts(line,has))
  if(!groups.every(group=>group.every(has)))return null
  let custom=false
  const urls=[]
  const text=groups.map(group=>group.map(key=>{
    const variants=library[key],previous=last.get(key)
    const other=variants.filter(v=>v!==previous)
    const entry=preview?(previous??variants[0]):other[Math.floor(Math.random()*other.length)]??variants[0]
    if(!preview)last.set(key,entry)
    if(variants.length>1||entry.text)custom=true
    urls.push(entry.url??entry)
    return entry.text??key
  }).join('')).join(' ')
  return {text,urls,custom}
}

export function tracks(phrase,parts){
  return narrationFor(phrase,parts)?.urls??null
}

// Provider MP3s often include ~300 ms of silence on each side. Keep a
// short margin around the voice, preserving breaths and pauses inside it.
export function bounds(buffer){
  const samples=buffer.getChannelData(0),rate=buffer.sampleRate
  let first=0,last=samples.length
  while(first<last&&Math.abs(samples[first])<.003)first++
  while(last>first&&Math.abs(samples[last-1])<.003)last--
  if(last<=first)throw Error('silent audio')
  const from=Math.max(0,first/rate-.045)
  return [from,Math.min(buffer.duration,last/rate+.055)-from]
}

export async function playTracks(context,urls,job,done){
  const abort=new AbortController(),nodes=[]
  job.cancel=()=>{
    abort.abort()
    for(const node of nodes){node.onended=null;node.stop()}
  }
  const buffers=await Promise.all(urls.map(async url=>{
    const response=await fetch(url,{signal:abort.signal})
    if(!response.ok)throw Error('audio')
    return context.decodeAudioData(await response.arrayBuffer())
  }))
  abort.signal.throwIfAborted()
  const ranges=buffers.map(bounds)
  let when=context.currentTime
  for(const [i,buffer] of buffers.entries()){
    const node=context.createBufferSource()
    node.buffer=buffer
    node.connect(context.destination)
    nodes.push(node)
    const [from,duration]=ranges[i]
    node.start(when,from,duration)
    when+=duration+.11
  }
  nodes.at(-1).onended=done
}
