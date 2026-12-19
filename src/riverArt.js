// One continuous waterway runs along the foreground, under every landing.
const meadow=`<path d="M-148 240Q-187 182-136 152Q-125 101-52 107Q6 79 54 103Q117 90 134 143Q184 167 157 222Q181 275 106 290Q30 316-51 301Q-146 309-148 240Z" fill="#ffd17d" stroke="#fff6cd" stroke-width="9"/>
  <path d="M-147 226Q-180 174-136 152Q-125 101-52 107Q6 79 54 103Q117 90 134 143Q180 164 155 211Q168 255 100 270Q6 297-61 280Q-139 282-147 226Z" fill="#70c758"/>
  <path d="M-150 211Q-170 168-136 146Q-116 92-53 101Q5 76 54 98Q117 87 135 139Q174 154 154 209Q152 253 93 260Q-8 285-80 264Q-144 255-150 211Z" fill="url(#rv-grass)"/>
  <path d="M-127 187l-8-13 12 7 5-20 3 19 12-5-8 13M97 232l-6-12 9 4 6-15 1 16 10-4-7 11M-28 114l-6-9 8 3 4-10 3 11 6-4-6 10" fill="#70bc49"/>
  <path d="M-76 277q14-15 30 0q-14 7-30 0M80 277q8-11 17 0q-8 6-17 0" fill="#da994e"/>
  <g fill="#fffceb" stroke="#fffceb" stroke-width="5">
    <circle cx="-107" cy="224" r="6"/><circle cx="-124" cy="211" r="4"/><circle cx="123" cy="167" r="6"/>
  </g>
  <g fill="#ffad3d"><circle cx="-107" cy="224" r="4"/><circle cx="-124" cy="211" r="3"/><circle cx="123" cy="167" r="4"/></g>
  <g fill="#dfa15a" stroke="#a55b30" stroke-width="4">
    <path d="M-50 272H50V315H-50Z"/><path d="M-50 286H50M-50 300H50"/>
    <rect x="-55" y="269" width="13" height="50" rx="5"/><rect x="42" y="269" width="13" height="50" rx="5"/>
  </g>`

export function riverside(island){
  return `<svg class="rv-land" viewBox="0 0 1000 430" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="rv-water" x2="0" y2="1"><stop stop-color="#9beedb"/><stop offset=".47" stop-color="#48cfe2"/><stop offset="1" stop-color="#28aacb"/></linearGradient>
      <linearGradient id="rv-grass" x2="0" y2="1"><stop stop-color="#cdf779"/><stop offset="1" stop-color="#99df56"/></linearGradient>
    </defs>
    <rect width="1000" height="150" fill="#a5e8ff"/>
    <circle cx="897" cy="55" r="33" fill="#fff19e" stroke="#fffbcd" stroke-width="6"/>
    <path d="M52 49q-16-18 14-23q29-36 61 0q36-1 33 23ZM726 34q-6-15 15-16q22-24 44 0q25 2 21 16Z" fill="#fff" opacity=".91"/>
    <path fill="#70d6bc" d="M0 78Q99 3 175 73Q246 25 302 79Q368 25 465 86Q610 0 755 84Q791 48 842 69Q932 18 1000 73V116H0Z"/>
    <path fill="#47b897" d="M0 64Q56 42 95 80Q158 47 244 89Q312 67 371 90Q486 63 539 89Q650 71 710 93Q776 58 841 82Q925 49 1000 74V108H0Z"/>
    <path d="M0 90Q192 85 318 96T682 96T1000 92V430H0Z" fill="url(#rv-water)"/>
    <g stroke="#dcfff9" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85">
      <path d="M291 120h57m12 0h15m31 31h51m72-26h32m88-9h46m-331 120h40m14 0h13m144-36h75m-170 88h52m93 9h42m-382 20h36M22 344h43m259 27h46m17 0h12m210-23h43m273-35h31M15 408h95m308 2h32m18 0h10m253-5h57m107 0h91"/>
      <path d="M342 180q13 8 28 0t30 0m127 57q13 8 28 0t30 0m-76 112q13 8 28 0t30 0"/>
    </g>
    ${[170,...(island?[500]:[]),830].map(x=>'<g transform="translate('+x+' 0) scale('+(island ? .86 : 1)+' 1)">'+meadow+'</g>').join('')}
    <g transform="translate(927 76)"><path stroke="#99562e" stroke-width="6" d="M0 0v70"/><path fill="#ff7561" stroke="#fff5c1" stroke-width="3" d="M0 0h52l-12 14 12 14H0Z"/><circle r="6" fill="#ffde5a"/></g>
    ${[[38,313],[699,355],[336,415],...(island?[]:[[405,289],[632,188]])].map(([x,y])=>`<g transform="translate(${x} ${y})">
      <path d="M0 0L17-6C5-17-27-11-23 3C-18 17 19 16 23 1Z" fill="#61d385" stroke="#249b80" stroke-width="3"/>
      <path fill="#ffd5e2" d="M-11-5Q-11-15-4-11L0-20 5-11Q16-17 10-4Q0 5-11-5Z"/>
    </g>`).join('')}
  </svg>`
}

export const hull=`<svg viewBox="0 0 280 71" aria-hidden="true">
  <ellipse cx="140" cy="57" rx="117" ry="12" fill="#126a98" opacity=".35"/>
  <path d="M9 8H271Q259 57 222 57H58Q21 57 9 8Z" fill="#db7937" stroke="#843e25" stroke-width="5"/>
  <path d="M22 30H258" fill="none" stroke="#ae5127" stroke-width="4"/>
  <path d="M11 10Q140 20 269 10" fill="none" stroke="#904923" stroke-width="18" stroke-linecap="round"/>
  <path d="M11 8Q140 18 269 8" fill="none" stroke="#ffd977" stroke-width="10" stroke-linecap="round"/>
  <g fill="#fff0bb" stroke="#8b4829" stroke-width="3"><circle cx="45" cy="34" r="6"/><circle cx="235" cy="34" r="6"/></g>
  <circle cx="140" cy="34" r="21" fill="#ff6244" stroke="#a04028" stroke-width="3"/>
  <circle cx="140" cy="34" r="16" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="12.57 12.57"/>
  <circle cx="140" cy="34" r="10" fill="#96452e"/>
  <path d="M15 59Q41 65 64 59T111 59M170 59Q191 65 213 59T265 59" fill="none" stroke="#d5fffa" stroke-width="5" stroke-linecap="round"/>
</svg>`
