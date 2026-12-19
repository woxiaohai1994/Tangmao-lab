import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'

export const types={wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4'}
export const validClip=name=>/^[0-9a-f]{64}\.(wav|mp3|m4a)$/.test(name)
const tag='<script type="application/json" id="paw-voices">'
export function voicePage(html,dir,emit,entries){
  const release=join(dir,'pack.json')
  if(!entries&&!existsSync(release))return html
  entries??=JSON.parse(readFileSync(release,'utf8'))
  const start=html.indexOf(tag)
  if(start!==-1){
    const end=html.indexOf('</script>',start)
    if(end<0)throw Error('原语音包损坏，请先重新构建游戏')
    html=html.slice(0,start)+html.slice(end+9)
  }
  if(!html.includes('</head>'))throw Error('找不到游戏页面')
  const clips=new Map(),pack=Object.create(null)
  for(const {source,file,text} of entries){
    if(!validClip(file))throw Error('配音文件名无效')
    if(!clips.has(file)){
      const bytes=readFileSync(join(dir,file))
      const url='voices/'+file
      if(emit)emit({type:'asset',fileName:url,source:bytes})
      clips.set(file,emit?'./'+url:'data:'+types[file.split('.')[1]]+';base64,'+bytes.toString('base64'))
    }
    const url=clips.get(file)
    // Old manifests have just a URL. Store a rewrite and its audio together.
    ;(pack[source]??=[]).push(text&&text!==source?{url,text}:url)
  }
  const data=JSON.stringify(pack).replaceAll('<','\\u003c')
  return html.replace('</head>',()=>tag+data+'</script></head>')
}

// A saved draft may differ from the recording that is still approved.
export function releaseEntry(row){
  const {source,approved:file,selected,history}=row
  const text=selected?row.text:history.find(t=>t.file===file)?.text
  if(!text)throw Error('找不到已选录音的台词，请先重新选用录音：'+source.slice(0,36))
  return {source,file,text}
}
