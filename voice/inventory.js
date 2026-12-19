// A fresh process loads the current game modules, including newly added levels.
// Never import the studio database or receive the parent's provider key here.
import {script,roles} from './lines.js'
process.stdout.write(JSON.stringify({lines:script(),roles}))
