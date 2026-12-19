// The orchard is one continuous backdrop. Keep the glass and its scale
// separate so the level can move without moving the target.
export const orchard=`<svg class="ju-orchard" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none">
<defs>
  <linearGradient id="ju-sky" x2="0" y2="1"><stop stop-color="#72d9f4"/><stop offset=".58" stop-color="#fffde0"/></linearGradient>
  <linearGradient id="ju-wood" x2="0" y2="1"><stop stop-color="#ffdf97"/><stop offset="1" stop-color="#ffb66e"/></linearGradient>
  <linearGradient id="ju-green" x2="0" y2="1"><stop stop-color="#b3ec51"/><stop offset="1" stop-color="#35aa70"/></linearGradient>
  <radialGradient id="ju-citrus" cx=".35" cy=".24" r=".8"><stop stop-color="#fff276"/><stop offset=".6" stop-color="#ffaf22"/><stop offset="1" stop-color="#ff721a"/></radialGradient>
  <g id="ju-orange">
    <circle r="22" fill="url(#ju-citrus)" stroke="#df7118" stroke-width="2"/>
    <path d="M-14 -6Q-12 -12 -6 -13" stroke="#fff7bf" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M0 -18Q-5 -36 -22 -31Q-17 -16 0 -18Q5 -36 24 -30Q18 -15 0 -18" fill="#68c735" stroke="#348948" stroke-width="2"/>
  </g>
  <g id="ju-tree">
    <path d="M-44 359Q10 267 -35 97L8 65L19 180L94 92L102 123Q21 199 47 332Z" fill="#b77e4b"/>
    <path d="M-60 -45H215Q243 41 158 51Q152 115 103 112Q82 185 28 150Q-11 208 -60 178" fill="#299e62"/>
    <path d="M-50 -30H237Q222 31 151 35Q146 94 87 88Q35 168 -54 115" fill="url(#ju-green)"/>
    <path d="M24 64Q18 24 52 27Q60 52 24 64M95 37Q108 13 140 21Q125 48 95 37" fill="#cbf663"/>
    <use href="#ju-orange" x="65" y="91"/><use href="#ju-orange" transform="translate(166 26) scale(.72)"/>
  </g>
  <g id="ju-flower" fill="#fffce0"><circle cx="-6" r="5"/><circle cx="6" r="5"/><circle cy="6" r="5"/><circle cy="-6" r="5"/><circle r="5" fill="#ffaf36"/></g>
</defs>
<rect width="1000" height="500" fill="url(#ju-sky)"/>
<path d="M0 118Q54 48 125 90Q166 19 222 89Q274 76 287 117ZM661 157Q659 121 717 122Q769 40 813 104Q897 71 930 157Z" fill="#fff" opacity=".85"/>
<path d="M0 225Q112 126 255 201T555 205T1000 169V360H0" fill="#85d6af"/>
<path d="M0 211Q183 146 383 233Q536 281 778 198Q900 159 1000 209V360H0" fill="#b9e87c"/>
<path d="M0 285Q246 210 540 257T1000 229V360H0" fill="#def68d"/>
<use href="#ju-tree"/><use href="#ju-tree" transform="translate(1000 0) scale(-1 1)"/>
<path d="M0 215Q52 192 69 249Q126 230 136 289Q179 245 226 295Q324 270 367 309Q447 280 499 310Q531 257 623 302Q681 258 753 294Q812 231 866 279Q881 214 938 237Q959 190 1000 203V360H0" fill="url(#ju-green)"/>
${[[25,272],[78,305],[344,310],[621,315],[906,293],[973,266]].map(([x,y])=>`<use href="#ju-flower" x="${x}" y="${y}"/>`).join('')}
<path d="M0 330H1000V500H0Z" fill="url(#ju-wood)" stroke="#cd8243" stroke-width="4"/>
<path d="M0 336H1000M0 408H1000M0 487H1000" stroke="#fff1bc" stroke-width="6"/>
<path d="M0 403H1000M0 482H1000M309 332L286 403M755 403L796 482" stroke="#eb9a4f" stroke-width="4"/>
<path d="M75 365H208M112 371H156M551 383H699M24 463H218M53 470H162M360 428H510M688 451H947M863 443H982" stroke="#ec9554" stroke-width="5" stroke-linecap="round" opacity=".44"/>
<ellipse cx="23" cy="462" rx="64" ry="13" fill="#ab522c" opacity=".27"/>
<use href="#ju-orange" transform="translate(17 420) rotate(-18) scale(1.9)"/>
<g transform="translate(67 438) rotate(19)">
  <circle r="32" fill="#fff6c9" stroke="#f88115" stroke-width="5"/>
  <circle r="24" fill="#ffb72c"/>
  <path d="M-26 0H26M0 -26V26M-18 -18L18 18M-18 18L18 -18" stroke="#fffad6" stroke-width="4"/>
</g>
<use href="#ju-orange" transform="translate(987 372) rotate(24) scale(1.45)"/>
</svg>`

const glass='M43 29V41Q43 46 31 54Q16 64 16 88V194Q16 228 49 229Q100 235 151 229Q184 228 184 194V88Q184 64 169 54Q157 46 157 41V29Z'
export const surface=fraction=>217-164*fraction
export function jar(j,capacity,amount,goal){
  const id='ju-'+j
  const ticks=Array.from({length:capacity-1},(_,n)=>{
    const y=surface((n+1)/capacity)
    return `<path d="M169 ${y}h-${(n+1)%5===0?25:13}"/>`
  }).join('')
  const y=surface(goal/capacity)
  return `<svg class="ju-glass" aria-hidden="true" viewBox="0 0 200 240">
    <defs>
      <linearGradient id="${id}g"><stop stop-color="#7cdbdd"/><stop offset=".17" stop-color="#efffff"/><stop offset=".65" stop-color="#ffffff"/><stop offset=".93" stop-color="#bcebee"/><stop offset="1" stop-color="#77d4d7"/></linearGradient>
      <linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#ffcc28"/><stop offset=".5" stop-color="#ff9414"/><stop offset="1" stop-color="#fc6419"/></linearGradient>
      <clipPath id="${id}clip"><path d="M54 36Q54 48 41 57Q25 67 25 88V190Q25 216 50 218Q100 223 150 218Q175 216 175 190V88Q175 67 159 57Q146 48 146 36Z"/></clipPath>
    </defs>
    <path d="${glass}" fill="url(#${id}g)" fill-opacity=".85" stroke="#277a82" stroke-width="5"/>
    <path d="M24 197Q24 219 51 220Q100 224 149 220Q176 219 176 197" fill="none" stroke="#73ccd3" stroke-width="7"/>
    <g clip-path="url(#${id}clip)">
      <g class="ju-liquid" transform="translate(0 ${surface(amount/capacity)})" opacity="${amount?1:0}">
        <rect x="20" width="160" height="175" fill="url(#${id}f)"/>
        <ellipse cx="100" rx="77" ry="8" fill="#ffe45f" stroke="#fff487" stroke-width="3"/>
        <g fill="#fff6a3" opacity=".68"><circle cx="59" cy="35" r="5"/><circle cx="69" cy="23" r="3"/><circle cx="128" cy="58" r="6"/><circle cx="145" cy="81" r="3"/><circle cx="63" cy="117" r="7"/></g>
      </g>
    </g>
    <g fill="none" stroke-linecap="round">
      <path d="M38 99V82Q38 71 49 66M38 117V148" stroke="white" stroke-width="10" opacity=".88"/>
      <path d="M41 191Q41 205 57 205" stroke="white" stroke-width="7" opacity=".65"/>
      <g stroke="#296472" stroke-width="3" opacity=".62">${ticks}</g>
    </g>
    <rect x="32" y="13" width="136" height="22" rx="10" fill="url(#${id}g)" stroke="#277a82" stroke-width="5"/>
    <ellipse cx="100" cy="13" rx="64" ry="8" fill="#b2ebec" stroke="#277a82" stroke-width="4"/>
    <ellipse cx="100" cy="13" rx="51" ry="4" fill="#45949e"/>
    <path d="M38 ${y}H166" stroke="white" stroke-width="7" opacity=".86"/>
    <path d="M38 ${y}H166" stroke="currentColor" stroke-width="4" stroke-dasharray="10 6"/>
  </svg>`
}
