import {doubao,tts3} from './doubao.js'
import {system} from './voices.js'
export default {
  id:tts3,
  familyEngines:{},
  "voices": {
    ...Object.fromEntries(Object.entries(doubao).map(([id,item])=>[id,item.label])),
    ...system
  },
  "emotions": {
    "neutral": "中性",
    "happy": "开心",
    "sad": "悲伤",
    "angry": "愤怒",
    "fearful": "恐惧",
    "disgusted": "厌恶",
    "surprised": "惊讶"
  }
}
