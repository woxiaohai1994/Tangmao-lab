import test from 'node:test'
import assert from 'node:assert/strict'
import childProcess from 'node:child_process'
import {syncBuiltinESMExports} from 'node:module'
import {readKey,saveKey,keyStatus,clearKey} from '../voice/credentials.js'

// No real keychain access. Model the security CLI within this test process.
test('credential storage returns status only, validates input and keeps secrets out of argv',t=>{
  let stored=null
  const fake=t.mock.method(childProcess,'spawnSync',(path,args,{input})=>{
    assert.equal(path,'/usr/bin/security')
    if(args[0]==='-i'){
      assert.deepEqual(args,['-i'])
      const encoded=input.match(/ -X ([a-f0-9]+)\n$/)[1]
      stored=Buffer.from(encoded,'hex').toString()
    }else if(args[0]==='delete-generic-password')stored=null
    else {
      assert.equal(args[0],'find-generic-password')
      if(!stored)return {status:44}
      return {status:0,stdout:args.includes('-w')?stored+'\n':'metadata'}
    }
    return {status:0,stdout:''}
  })
  syncBuiltinESMExports()
  t.after(()=>{fake.mock.restore();syncBuiltinESMExports()})
  const storage=process.platform==='darwin'?'keychain':'session'
  assert.deepEqual(keyStatus(),{configured:false,storage})
  assert.throws(()=>saveKey('invalid\ncommand'))
  assert.equal(fake.mock.callCount(),storage==='keychain'?1:0)
  for(const value of ['example-test-key','replacement-test-key']){
    saveKey(value)
    assert.deepEqual(keyStatus(),{configured:true,storage})
    assert.equal(readKey(),value)
  }
  clearKey()
  assert.throws(()=>readKey())
  assert.deepEqual(keyStatus(),{configured:false,storage})
})
