import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {voicePage} from './pack.js'

// Only swap the recording index. A new game build may be in progress elsewhere.
export function publishVoices(root,dir,pack){
  const web=join(root,'play'),offline=join(root,'dist')
  mkdirSync(join(web,'voices'),{recursive:true})
  const files=[]
  function prepare(path,contents){
    const file={path,temp:path+'.voice.tmp',before:existsSync(path)?readFileSync(path):null}
    files.push(file)
    const value=typeof contents==='function'?contents(file.before.toString('utf8')):contents
    writeFileSync(file.temp,value)
  }
  function emit({fileName,source}){
    const path=join(web,fileName)
    if(!existsSync(path))writeFileSync(path,source,{flag:'wx'})
  }
  try{
    prepare(join(web,'index.html'),html=>voicePage(html,dir,emit,pack))
    prepare(join(offline,'index.html'),html=>voicePage(html,dir,null,pack))
    prepare(join(dir,'pack.json'),JSON.stringify(pack))
    for(const file of files){
      if(file.before&&!file.before.equals(readFileSync(file.path)))throw Error('游戏版本已更新，请重新打包')
      renameSync(file.temp,file.path)
      file.applied=true
    }
  }catch(error){
    for(const file of files)if(file.applied){
      writeFileSync(file.temp,file.before)
      renameSync(file.temp,file.path)
    }
    throw error
  }finally{
    for(const file of files)if(!file.applied)rmSync(file.temp,{force:true})
  }
}
