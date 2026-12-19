// Standard voices only. IDs and public samples from the vendors' voice lists.
// https://docs.volcengine.com/docs/doubao-voice/voice-list-3-0-1?lang=zh
// https://docs.volcengine.com/docs/doubao-voice/tone-list-3?lang=zh
export const tts3='volc/doubao-seed-tts-3.0'
export const tts2='volc/seed-tts-2.0'
export const vivi='zh_female_vv_uranus_bigtts'
export const sichuanVoice='multi_female_sichuandialectfemalevoicedb_3_v3_uranus_bigtts'
export const doubao={}
export const officialSamples={}
function add(engine,id,name,file){
  doubao[id]={engine,label:'豆包 '+(engine===tts3?'3.0':'2.0')+' · '+name}
  if(file)officialSamples[id]='https://portal.volccdn.com/obj/volcfe/cloud-universal-doc/upload_'+file
}
add(tts3,'multi_male_sunwukong_v3_uranus_bigtts','猴哥','d755a4d1a72c2e3d13be0597b1c88b54.mp3')
add(tts3,sichuanVoice,'安逸川妹','48ec5c531d3be00908909c4aa8fbd10c.mp3')
add(tts3,'multi_male_kailangdidi_v3_uranus_bigtts','开朗弟弟','4e2efd8d7e09442bd4b3cbd8ccdccbcb.mp3')
add(tts3,'multi_female_xiaoxue_v3_uranus_bigtts','儿童绘本','543785cdd323900a3930b6f284685b7c.mp3')
add(tts3,'multi_female_shaoergushi_v3_uranus_bigtts','少儿故事','5414e25366990b1048bb81abd4af10bf.mp3')
add(tts3,'multi_female_qiaopinv_v3_uranus_bigtts','俏皮女声','44f04954fdbe35cd6a1bf2715d00fa23.mp3')
add(tts3,'multi_male_liangsangmengzai_v3_uranus_bigtts','亮嗓萌仔','a791d8ff3b92708361c6fcb907fd57df.mp3')
add(tts3,'multi_female_tuanzi_v3_uranus_bigtts','团子','4bedf8ea04e52978d56b00d358f397ca.wav')
add(tts3,'multi_female_huoliyingxiao_nv_v3_uranus_bigtts','活力小满','fac4b75253fbdf4d078e897a630a9e21.mp3')
add(tts3,'multi_female_wenrouxiaoya_v3_uranus_bigtts','温柔小雅','82c2782b2bf6b13700dac469f9c27e00.mp3')
add(tts3,'multi_female_kefunvsheng_v3_uranus_bigtts','暖阳女声','cc09ebca7afa026dc3b307f7561f63dc.mp3')
add(tts3,'multi_male_lanyinmianbao_v3_uranus_bigtts','懒音绵宝','ba145c25d700a0ba6cf8a64ab6532cf1.mp3')
add(tts3,'multi_female_wenroushunv_v3_uranus_bigtts','温柔淑女','2cc58593ed9eaffcf7a44bd95bc344e5.mp3')
add(tts3,'multi_male_m191_v3_uranus_bigtts','云舟','0f913f682e40df02f45e4a00d1a2d5cb.wav')
add(tts3,'multi_male_taocheng_v3_uranus_bigtts','小天','4b5db3c199e94e5eaa70e32e882243ff.wav')
add(tts3,'multi_male_qingcang_v3_uranus_bigtts','擎苍','fbd5817a9532ae4762ce99ec540f4551.mp3')
add(tts2,'zh_male_sunwukong_uranus_bigtts','猴哥')
add(tts2,'zh_male_tangseng_uranus_bigtts','唐僧')
add(tts2,'zh_male_zhubajie_uranus_bigtts','猪八戒')
add(tts2,'zh_female_popo_uranus_bigtts','婆婆')
add(tts2,'zh_male_naiqimengwa_uranus_bigtts','奶气萌娃')
add(tts2,'zh_male_tiancaitongsheng_uranus_bigtts','天才童声')
add(tts2,'zh_female_lingling_uranus_bigtts','玲玲姐姐')
add(tts2,'zh_female_wenroumama_uranus_bigtts','温柔妈妈')
add(tts2,vivi,'Vivi')
add(tts2,'zh_male_kailangdidi_uranus_bigtts','开朗弟弟')
add(tts2,'zh_female_xiaoxue_uranus_bigtts','儿童绘本')
add(tts2,'zh_female_shaoergushi_uranus_bigtts','少儿故事')
add(tts2,'zh_male_shaonianzixin_uranus_bigtts','少年梓辛')
add(tts2,'zh_female_linjianvhai_uranus_bigtts','邻家女孩')
add(tts2,'zh_female_mengyatou_uranus_bigtts','萌丫头')
add(tts2,'zh_male_kuailexiaodong_uranus_bigtts','快乐小东')

// https://help.aliyun.com/zh/model-studio/multimodal-timbre-list
officialSamples['longanhuan_v3.1']='https://g-adoc.alcasset.com/media/maas_docs/sfm-cn/zh/audios/6a4b3c2d1e0f9273.wav'
officialSamples['longanlingxin_v3.1']='https://g-adoc.alcasset.com/media/maas_docs/sfm-cn/zh/audios/6a4b3c2d1e0f9279.wav'
officialSamples['longanfengyue_v3.1']='https://g-adoc.alcasset.com/media/maas_docs/sfm-cn/zh/audios/6a4b3c2d1e0f9270.wav'
officialSamples['xunanchuan_v3.1']='https://g-adoc.alcasset.com/media/maas_docs/sfm-cn/zh/audios/6a4b3c2d1e0f927e.wav'
