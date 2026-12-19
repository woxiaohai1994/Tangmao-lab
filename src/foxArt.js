const grove=`<g id="fx-trees">
  <path fill="#317f5a" d="M-10 203V10H283Q201 46 181 139Q128 110 123 192Z"/>
  <path fill="#966136" d="M8 203Q44 112 9 -45H52Q66 77 125 51Q54 98 79 200Z"/>
  <path fill="#c98443" d="M28 194Q55 132 34 20L61 95Q41 129 58 201Z"/>
  <path fill="#419f50" d="M-20 133Q42 147 78 89Q133 104 164 44Q241 80 288 -10H-10Z"/>
  <path fill="#8fd449" d="M-15 100Q55 132 71 56Q111 82 130 28Q196 57 224 -10H-15Z"/>
  <path fill="#c6ed68" d="M5 63Q10 25 52 19Q47 53 5 63M89 14Q120 7 115 29Q85 32 89 14"/>
  <path fill="#50ae56" d="M-5 151Q29 138 48 185Q89 141 104 186Q155 161 172 213H-5Z"/>
</g>`
export const forest=`<svg aria-hidden="true" class="fx-forest" viewBox="0 0 1000 470" preserveAspectRatio="none">
  <defs>${grove}
    <linearGradient id="fx-grass" x2="0" y2="1"><stop stop-color="#d8f596"/><stop offset="1" stop-color="#75cc64"/></linearGradient>
    <g id="fx-shroom" stroke-width="3"><path d="M-8 0L-12 26Q0 35 12 26L8 0" fill="#fff3bc" stroke="#96612f"/>
      <path d="M-27 2C-19 -46 20 -42 27 2Q0 10 -27 2" fill="#ff7052" stroke="#b64a2d"/>
      <circle cx="-9" cy="-13" r="6" fill="#fff3cc"/><circle cx="11" cy="-6" r="4" fill="#fff3cc"/></g>
    <g id="fx-flower" fill="#fffbea"><circle cx="-6" r="6"/><circle cx="6" r="6"/><circle cy="6" r="6"/><circle cy="-6" r="6"/><circle r="5" fill="#ffae25"/></g>
  </defs>
  <rect width="1000" height="220" fill="#9ce6ed"/>
  <path d="M0 103Q160 22 300 106Q393 36 505 127Q705 27 823 63L1010 23V234H0Z" fill="#7fcda2"/>
  <path d="M0 100Q380 181 579 120T1000 102V245H0Z" fill="#addc66"/>
  <use href="#fx-trees"/><use href="#fx-trees" transform="translate(1000) scale(-1 1)"/>
  <path fill="url(#fx-grass)" d="M0 204Q169 128 477 158T1000 177V470H0Z"/>
  ${Array.from({length:50},(_,j)=>`<path transform="translate(${(j*347)%1000} ${187+(j*61)%272})" fill="#58ab55" opacity=".48" d="M0 5l-6 -13Q1 -6 2 0L12 -9L6 5Z"/>`).join('')}
  ${[[67,226],[142,178],[31,354],[233,384],[822,241],[912,362],[972,218]].map(([x,y])=>`<use href="#fx-flower" x="${x}" y="${y}"/>`).join('')}
  <use href="#fx-shroom" transform="translate(47 390) rotate(-16)"/><use href="#fx-shroom" transform="translate(92 399) scale(.6)"/>
  <use href="#fx-shroom" transform="translate(960 397) rotate(12) scale(.85)"/>
  <use href="#fx-shroom" transform="translate(927 411) scale(.49)"/>
</svg>`

export const den=`<svg viewBox="0 0 130 106" aria-hidden="true">
  <ellipse cx="65" cy="86" rx="63" ry="12" fill="#3e8749" opacity=".56"/>
  <path d="M7 82Q8 13 65 13T123 82Q67 99 7 82Z" fill="#d79451" stroke="#8c562c" stroke-width="4"/>
  <path d="M26 85Q25 34 65 34T104 85Q65 94 26 85Z" fill="#59301f" stroke="#8c512c" stroke-width="5"/>
  <path d="M10 53Q1 40 19 32Q11 15 36 17Q48 -2 66 11Q87 -3 95 17Q120 17 114 33Q132 48 115 51Q105 51 90 36Q49 19 24 48Q18 56 10 53" fill="#72cb40" stroke="#37833e" stroke-width="4"/>
  <path d="M19 35Q22 17 41 20Q47 7 65 15Q77 2 91 20Q98 17 108 27Q86 20 79 26Q57 13 19 35" fill="#c6ef4b"/>
  <path d="M13 78l3 -11M115 79l-2 -9" stroke="#ffc578" stroke-width="6" stroke-linecap="round"/>
</svg>`
