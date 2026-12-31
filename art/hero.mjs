// Draws the still parts of the hero: the makers' workshop, the front door and the hills, with plaster and printed grain in the shading.
// The parts that move are in components/hero-story.tsx. To change the art, edit it and run:  node art/hero.mjs
import { paint } from "./paint.mjs";

// Grain: dots packed by how solid the shape's gradient is, so shading looks printed instead of smooth
const dots = (id, color, seed) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3.1 0 0 0 -1.05" result="n"/><feComposite in="SourceAlpha" in2="n" operator="arithmetic" k1="0" k2="1" k3="1" k4="-1"/><feComponentTransfer result="m"><feFuncA type="linear" slope="5"/></feComponentTransfer><feFlood flood-color="${color}"/><feComposite in2="m" operator="in"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;
const fade = (id, line, stops) => `<linearGradient id="${id}" ${line}>${stops.map(([at, o]) => `<stop offset="${at}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
const defs = `<defs>${dots("dark", "#a35c00", 4)}${dots("light", "#fff0b8", 9)}
<filter id="plaster" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045 .055" numOctaves="5" seed="3"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .92 0 0 0 0 .62 2.6 0 0 0 -1.15"/><feComposite in2="SourceAlpha" operator="in"/></filter>
${fade("down", 'x1="0" x2="0" y1="0" y2="1"', [[0.25, 0], [1, 0.62]])}${fade("right", 'x1="0" x2="1" y1="0" y2=".5"', [[0.3, 0], [1, 0.66]])}${fade("left", 'x1="1" x2="0" y1=".6" y2="0"', [[0.45, 0], [1, 0.6]])}${fade("full", 'x1="0" x2=".3" y1="0" y2="1"', [[0, 0.3], [1, 0.72]])}${fade("hill", 'x1="0" x2=".12" y1="0" y2="1"', [[0.1, 0], [0.9, 0.5]])}${fade("crest", 'x1="0" x2="0" y1="0" y2="1"', [[0, 0.4], [0.42, 0]])}</defs>`;
const page = (body, box, w, h) => `<!DOCTYPE html><body style="margin:0;background:none"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${box}" preserveAspectRatio="none" style="display:block">${defs}${body}</svg></body>`;

const workshop = `
  <defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="#f3b52c"/><stop offset="1" stop-color="#e9a51f"/></linearGradient><linearGradient id="s" x2="0" y2="1"><stop stop-color="#cf8d17"/><stop offset="1" stop-color="#bf7d10"/></linearGradient></defs>
  <path d="M208 24L246 6V140H208Z" fill="url(#s)"/>
  <path d="M-60 24L-20 6H246L208 24Z" fill="#ffe99a"/>
  <path d="M-60 24H208V150H-60Z" fill="url(#f)"/>
  <path d="M-60 24H208V33H-60Z" fill="#fbd45a"/>
  <path d="M310 160L352 138V340H310Z" fill="url(#s)"/>
  <path d="M-60 160L-20 138H352L310 160Z" fill="#ffe99a"/>
  <path d="M208 160L246 138H262L224 160Z" fill="#e9a51f" opacity=".45"/>
  <path d="M-60 160H310V340H-60Z" fill="url(#f)"/>
  <path d="M-60 160H310V169H-60Z" fill="#fbd45a"/>
  <path d="M-60 312H310V340H-60Z" fill="#d6951b"/>
  <path d="M310 312L352 296V340H310Z" fill="#ad700c"/>
  <path d="M-60 24H208V150H-60Z" fill="#fff" filter="url(#plaster)" opacity="0.5"/>
  <path d="M-60 160H310V312H-60Z" fill="#fff" filter="url(#plaster)" opacity="0.5"/>
  <path d="M-60 24H208V150H-60Z" fill="url(#down)" filter="url(#dark)" opacity="0.75"/>
  <path d="M-60 160H310V312H-60Z" fill="url(#down)" filter="url(#dark)" opacity="0.75"/>
  <path d="M-60 24H208V150H-60Z" fill="url(#left)" filter="url(#light)" opacity="0.8"/>
  <path d="M-60 160H310V312H-60Z" fill="url(#left)" filter="url(#light)" opacity="0.8"/>
  <path d="M208 24L246 6V140H208Z" fill="url(#full)" filter="url(#dark)" opacity="0.8"/>
  <path d="M310 160L352 138V340H310Z" fill="url(#full)" filter="url(#dark)" opacity="0.8"/>
  <path d="M-60 312H310V340H-60Z" fill="url(#right)" filter="url(#dark)" opacity="0.8"/>
  <path d="M310 312L352 296V340H310Z" fill="url(#full)" filter="url(#dark)" opacity="0.8"/>
  <path d="M-60 24L-20 6H246L208 24Z" fill="url(#right)" filter="url(#dark)" opacity="0.35"/>
  <path d="M-60 160L-20 138H352L310 160Z" fill="url(#right)" filter="url(#dark)" opacity="0.35"/>
  <g><g transform="translate(268 149) rotate(-62) scale(0.62)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(268 149) rotate(58) scale(0.62)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(268 149) rotate(-34) scale(0.62)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(268 149) rotate(32) scale(0.62)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(268 149) rotate(0) scale(0.62)"><path d="M0 4C-14-8-13-40 0-46C13-40 14-8 0 4Z" fill="#4f9a7b"/>
  <path d="M0 0V-36" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g></g>`;

const home = `
  <defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="#f7bf38"/><stop offset="1" stop-color="#eba823"/></linearGradient></defs>
  <path d="M236 120H400V340H236Z" fill="#cf8d17"/>
  <path d="M236 120H400V130H236Z" fill="#fbd45a"/>
  <path d="M74 340V142A104 104 0 0 1 282 142V340Z" fill="#c07e10"/>
  <path d="M52 340V142A104 104 0 0 1 260 142V340Z" fill="url(#f)"/>
  <path d="M52 142A104 104 0 0 1 260 142" fill="none" stroke="#ffe99a" stroke-width="9"/>
  <path d="M52 340V142A104 104 0 0 1 260 142V340Z" fill="#fff" filter="url(#plaster)" opacity="0.5"/>
  <path d="M236 120H400V340H236Z" fill="url(#down)" filter="url(#dark)" opacity="0.8"/>
  <path d="M260 142A104 104 0 0 1 282 142V340H260Z" fill="url(#full)" filter="url(#dark)" opacity="0.7"/>
  <path d="M52 340V142A104 104 0 0 1 260 142V340Z" fill="url(#right)" filter="url(#dark)" opacity="0.8"/>
  <path d="M52 340V142A104 104 0 0 1 260 142V340Z" fill="url(#left)" filter="url(#light)" opacity="0.8"/>
  <path d="M140 308H254V320H140Z" fill="#fff0bf"/>
  <path d="M128 320H266V331H128Z" fill="#fbdc7d"/>
  <path d="M116 331H278V343H116Z" fill="#fff0bf"/>
  <path d="M140 316H254V320H140ZM128 328H266V331H128Z" fill="#d6951b" opacity=".6"/>
  <path d="M140 308H254V320H266V331H278V343H116V331H128V320H140Z" fill="url(#right)" filter="url(#dark)" opacity="0.55"/>
  <path d="M294 340V322A14 14 0 0 1 322 322V340Z" fill="#9a3627"/>
  <g transform="translate(308 312) rotate(-62) scale(0.95)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(308 312) rotate(58) scale(0.95)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(308 312) rotate(-34) scale(0.95)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(308 312) rotate(32) scale(0.95)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(308 312) rotate(0) scale(0.95)"><path d="M0 4C-14-8-13-40 0-46C13-40 14-8 0 4Z" fill="#4f9a7b"/>
  <path d="M0 0V-36" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(70 340) rotate(-62) scale(0.8)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(70 340) rotate(58) scale(0.8)"><path d="M0 4C-14-8-13-24 0-30C13-24 14-8 0 4Z" fill="#2b5a48"/>
  <path d="M0 0V-20" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(70 340) rotate(-34) scale(0.8)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(70 340) rotate(32) scale(0.8)"><path d="M0 4C-14-8-13-34 0-40C13-34 14-8 0 4Z" fill="#3f8468"/>
  <path d="M0 0V-30" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
  <g transform="translate(70 340) rotate(0) scale(0.8)"><path d="M0 4C-14-8-13-40 0-46C13-40 14-8 0 4Z" fill="#4f9a7b"/>
  <path d="M0 0V-36" stroke="#1f4a3a" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>`;

const hills = `
  <path d="M0 70C220 10 420 40 640 78S1120 20 1470 60V220H0Z" fill="#fce083"/>
  <path d="M0 70C220 10 420 40 640 78S1120 20 1470 60V220H0Z" fill="url(#hill)" filter="url(#dark)" opacity="0.6"/>
  <path d="M0 70C220 10 420 40 640 78S1120 20 1470 60V220H0Z" fill="url(#crest)" filter="url(#light)" opacity="0.9"/>
  <path d="M0 130C260 80 520 92 760 128S1240 96 1470 120V220H0Z" fill="#f9cf55"/>
  <path d="M0 130C260 80 520 92 760 128S1240 96 1470 120V220H0Z" fill="url(#hill)" filter="url(#dark)" opacity="0.6"/>
  <path d="M0 130C260 80 520 92 760 128S1240 96 1470 120V220H0Z" fill="url(#crest)" filter="url(#light)" opacity="0.9"/>
  <path d="M0 176C300 150 560 150 800 172S1240 150 1470 166V220H0Z" fill="#f3bd38"/>
  <path d="M0 176C300 150 560 150 800 172S1240 150 1470 166V220H0Z" fill="url(#hill)" filter="url(#dark)" opacity="0.6"/>
  <path d="M0 176C300 150 560 150 800 172S1240 150 1470 166V220H0Z" fill="url(#crest)" filter="url(#light)" opacity="0.9"/>
  <path d="M330 186C440 172 520 206 660 197S880 158 1010 166S1130 194 1216 184L1290 196C1160 222 1080 190 990 187S800 224 650 222H380C330 214 300 196 330 186Z" fill="#fff3cc"/>
  <path d="M330 186C440 172 520 206 660 197S880 158 1010 166S1130 194 1216 184L1290 196C1160 222 1080 190 990 187S800 224 650 222H380C330 214 300 196 330 186Z" fill="url(#hill)" filter="url(#dark)" opacity="0.4"/>`;

await paint([
  { name: "workshop", html: page(workshop, "360 340", 540, 510), w: 540, h: 510, quality: 80, widths: [1080] },
  { name: "home", html: page(home, "320 340", 480, 510), w: 480, h: 510, quality: 80, widths: [960] },
  { name: "hills", html: page(hills, "1470 220", 1470, 230), w: 1470, h: 230, quality: 74, widths: [2200] },
]);
