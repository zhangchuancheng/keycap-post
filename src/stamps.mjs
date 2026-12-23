import { CITIES } from './routes.mjs';

const illustrations=[
  // The striped lamp, a sprig of coral and a little fishing boat.
  `<path d="M25 107Q44 81 80 94L120 90 143 107" fill="#3a8275"/>
    <path d="m65 101 9-54h24l8 54z" fill="#fffae8"/>
    <path d="m69 73 2-10h30l1 10zm-4 23 2-12h37l2 12z" fill="#eb4430"/>
    <path d="M68 49h36v-6H68zM73 43V29h26v14z" fill="#22435d"/>
    <path d="M77 31h18v11H77z" fill="#ffda65"/>
    <path d="M68 29h36L86 16z" fill="#fa5842"/>
    <g fill="none" stroke="#22435d" stroke-width="3"><path d="M86 18v-7M80 63v-7m0 26v-7M57 44H20m95 0h47"/></g>
    <path d="M116 97h40l-7 8h-26zm19-5V68l-16 24z" fill="#fff6df"/>
    <path d="M138 71v21h16Z" fill="#ff8860"/>`,
  `<path d="M9 95 35 42 73 84 130 51 176 99Z" fill="#cd6b95"/>
    <path d="M35 90Q64 60 38 18M44 44 14 34M41 59 72 45" fill="none" stroke="#724257" stroke-width="6"/>
    <g fill="#ffefea"><circle cx="37" cy="23" r="14"/><circle cx="17" cy="31" r="11"/><circle cx="61" cy="31" r="16"/><circle cx="77" cy="45" r="9"/><circle cx="27" cy="46" r="12"/></g>
    <rect x="46" y="60" width="105" height="37" rx="10" fill="#fff2cd"/>
    <path d="M46 85h105v7H46z" fill="#df3259"/>
    <path d="M56 66h17v13H56zm26 0h17v13H82zm26 0h16v13h-16zm22 0h15v13h-15z" fill="#3f5275"/>
    <g fill="#613556"><circle cx="65" cy="97" r="6"/><circle cx="135" cy="97" r="6"/></g>`,
  `<circle cx="90" cy="56" r="41" fill="#ffe3a2"/>
    <path d="M77 102 86 47h9l11 55z" fill="#fff9db"/>
    <path d="M72 49 90 33l20 16zM85 102V84h11v18Z" fill="#b13226"/>
    <g transform="rotate(-18 90 52)" fill="#984025">
      <path d="M90 52V9H76v32zm0 0v42h14V65Zm0 0H47v14h32Zm0 0h43V38h-31Z"/>
      <circle cx="90" cy="52" r="6" fill="#ff9958"/>
    </g>
    <path d="M15 99Q23 64 68 99m36 0q35-42 58 0" fill="#cd5a29"/>`,
  `<path d="M10 97 31 33 50 88 60 53 90 94 120 78 146 33 168 101Z" fill="#2b2773"/>
    <path d="M61 105q17-6 11-48h21q-4 29 13 48Z" fill="#fff3c5"/>
    <path d="M37 58Q48 21 83 24q33 1 48 34-51 12-94 0Z" fill="#a9ee4b"/>
    <path d="M77 102V88q5-12 11 0v14" fill="#5d4184"/>
    <g fill="#fff8b1"><circle cx="63" cy="48" r="6"/><circle cx="83" cy="33" r="5"/><circle cx="105" cy="52" r="7"/>
    <circle cx="32" cy="64" r="3"/><circle cx="119" cy="79" r="4"/><circle cx="139" cy="50" r="3"/><circle cx="54" cy="19" r="3"/></g>`,
  `<path d="M0 98 37 32 61 71 80 57 111 83 140 25 180 97" fill="#28878a"/>
    <path d="M14 99Q90 14 166 99h-31q-43-50-91 0Z" fill="#ffedbc"/>
    <path d="M13 92Q90 4 167 92" stroke="#9e4726" stroke-width="6" fill="none"/>
    <path d="M48 56h82v-7L88 25 48 48Z" fill="#143e56"/>
    <path d="M72 56V37h38v19" fill="#fa9951"/><path d="M55 38Q90 29 90 11q3 18 35 27Z" fill="#274763"/>`,
  `<circle cx="86" cy="63" r="47" fill="#23283f"/>
    <g stroke="#515068" fill="none" stroke-width="2"><circle cx="86" cy="63" r="34"/><circle cx="86" cy="63" r="39"/><circle cx="86" cy="63" r="29"/></g>
    <circle cx="86" cy="63" r="19" fill="#f24b3a"/><circle cx="86" cy="63" r="4" fill="#ffefc1"/>
    <path d="m148 28-3 44-23 13" stroke="#fff7d8" stroke-width="6" fill="none"/>
    <circle cx="149" cy="28" r="9" fill="#fff1ba"/><path d="M46 54Q58 32 93 18" stroke="#dfb6b0" stroke-width="4" fill="none"/>`,
  `<g fill="#152450"><path d="M11 97V66h12V40h17v33h13V25h13v72zm96 0V41h11V14h14v48h11V36h13v35h15v26Z"/></g>
    <path d="M34 49v15m23-33v21m66-32v45m24-24v21" stroke="#65e4ee" stroke-width="3"/>
    <path d="M14 80h150M12 98h156" stroke="#ffb159" stroke-width="4"/>
    <path d="M23 71h104q10 0 22 17H23Z" fill="#e4ffff"/>
    <path d="M23 80h99" stroke="#ff5353" stroke-width="6"/>`,
  `<path d="M0 99 42 50l13 13 15-19 13 19 32-46 50 78Z" fill="#456ca1"/>
    <path d="m97 43 18-26 24 34-19-10-9 8-3-11Z" fill="#f5ffff"/>
    <path d="M54 99V65h46v34z" fill="#fff8ea"/>
    <path d="M47 67q1-36 28-36t31 36Z" fill="#ef7647"/>
    <path d="m77 45 34-27 8 8-31 30Z" fill="#1b385d"/>
    <path d="M64 77h8v13h-8Zm20 0h8v13h-8Z" fill="#19436c"/>
    <path d="m44 16 3 8 10 4-10 3-3 10-3-10-10-3 10-4Z" fill="#fffacc"/>`,
];
export function postage(i,plain=false) {
  const c=CITIES[i];
  const bg=['#7cd9ed','#ffb6c9','#ffad51','#59429a','#94d5ca','#ef877a','#45619a','#90ceeb'][i];
  return `<svg class="stampArt" viewBox="0 0 180 144" role="img" aria-label="${c.name}邮票">
    <rect width="180" height="144" fill="${bg}"/>
    <circle cx="133" cy="30" r="17" fill="#fff3c7" opacity=".9"/>
    <path d="M0 84Q27 63 57 82T115 76q37-14 65 12v28H0Z" fill="${c.ink}" opacity=".34"/>
    <g fill="none" stroke="#fff9ed" stroke-width="3.2" stroke-linecap="round"><path d="M20 27q6-2 9 4 3-6 9-5m-4-9q4-2 8 3 4-4 7-3"/></g>
    ${illustrations[i]}
    <path d="M0 97q20 6 45 2c32-4 59 7 96 0q23-5 39 0v45H0Z" fill="${c.ink}"/>
    <path d="M6 103h29m32 2h23m41 1h34" stroke="#fbf4d4" stroke-width="2" opacity=".6"/>
    <g fill="#fffbea" font-family="Post,Microsoft YaHei,sans-serif" font-weight="900">
      <text x="11" y="133" font-size="20" letter-spacing="2">${c.name}</text>
      <text x="169" y="134" text-anchor="end" font-size="25">0${i+1}</text>
    </g>
    ${plain?'':'<rect x="5" y="5" width="170" height="134" fill="none" stroke="#fffaf0" stroke-width="2" opacity=".6"/>'}
  </svg>`;
}
export function postmark(i, text='已送达') {
  const c=CITIES[i];
  return `<div class="postmark" aria-hidden="true">
    <svg viewBox="0 0 140 114" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="59" cy="57" r="50"/><circle cx="59" cy="57" r="45"/>
      <path d="M11 40h96M11 74h96M99 40q8-6 18 0t20 0m-38 8q8-6 18 0t20 0m-38 8q8-6 18 0t20 0m-38 8q8-6 18 0t20 0m-38 8q8-6 18 0t20 0"/>
      <g fill="currentColor" text-anchor="middle" stroke="none" font-weight="1000">
        <text x="59" y="33" font-size="13">${c.name}</text>
        <text x="59" y="65" font-size="23" letter-spacing="3">${text}</text>
        <text x="59" y="89" font-size="11">POST 0${i+1}</text>
      </g>
    </svg>
  </div>`;
}
