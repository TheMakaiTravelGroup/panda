/* ═══ Panda · modul: Økonomi — modules/okonomi.v1.js ═══
   R1045–R1049 og R1051–R1061 (Wendie 18.–19.11.2026): hele Økonomi-menuen på dansk i dashboard-designet, bygget på
   kontoudskrifterne og e-conomics kontoplan. Sider: Overblik · Budget & resultat · Saldobalance · Moms & bogføring · Rapporter til revisor (R1103) · Leverandørbetalinger · Dolphin (R1111) ·
   Bank & afstemning · Likviditet · Interne balancer · Afklaring · Flere sider.

   Data (maldivia-core):
     · vk_bank_aar            alle banklinjer 01.01→ (kategori, konto, person, rejse, bilag_fil, econ_bilag) — kan rettes her
     · v_resultat_rejse_live  omsætning, indkøb og dækningsbidrag pr. rejse i REALTID (R1089, 07.12.2026): omsætning =
                              kundens indbetalinger minus refusioner, indkøb = ydelserne i Panda. Fejler visningen, bruges
                              vk_resultat_rejse (øjebliksbillede 18.11.2026), og siden siger det.
     · fx_rates_nationalbanken  Nationalbankens dagskurser til kursgevinsten (R1089) — før: fast øjebliksbillede 17.11
     · vk_bank_fordeling      metode «Erstatning…» = forsikringserstatning, andre driftsindtægter (R1089)
     · vk_bank_person         personfordelingen af studieture og køb (WEN/RAS/EMI/TEAM, fælles delt 50/50) — intern
                              balance og «Interne balancer» (R1090). Før: kun banklinjer mærket WP/RK.
     · vk_budget, vk_resultat_afklaring, gl_accounts
     · vk_reference           øjebliksbilleder: e-conomic saldobalance og posteringer, DRIFTSBUDGET, Vendor Payments Due, solgte rejser

   EGEN FIL som Sales (modules/sales.v1.js). index.html har tre korte kroge:
     · finSubtabs()   → knappen «Økonomi 2026»
     · viewResultat() → PandaOkonomi.vent() straks, PandaOkonomi.aabn() henter og tegner
     · PANDA_ROUTES.resultat
   Mangler filen, eller går noget galt, vises et kort med besked i den klassiske Økonomi-side — intet andet påvirkes.

   Selve siden (stil + tegning) er prototypen «Panda · Økonomi», som Wendie har gennemgået 19.11.2026. Den ligger i sin egen
   skygge-rod inde i Pandas skal, så dens stil ikke kan ramme resten af Panda — og omvendt.

   R1089 (Wendie 07.12.2026: «hvorfor er tallene ikke i realtid pr i dag?»): alt regnes, når siden åbnes — rejserne fra
   kundebetalinger og ydelser, drift og løn fra banklinjerne, kursgevinsten med Nationalbankens seneste kurs. Overblikkets
   overskrift er resultat før afskrivninger og skat (med erstatning og kursgevinst). Budgettet sammenlignes kun med de
   samme måneder; den løbende måned vises som forventet. Resten af året skønnes som seneste hele måned (Wendie 06.12.2026). */
window.PandaOkonomi = (function(){
'use strict';
const VERSION = 'okonomi v1.37';
const AAR = 2026;
let VAERT = null, ROD = null, INDRE = null, OBS = null, LAESER = false, APP = null, GEMT_S = null, D = null;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hvem = () => window.ME || window.MYNAME || window.MYEMAIL || '';
const STIL_DOK = 'body.ok-paa{overflow:hidden!important}body.ok-paa #app,body.ok-paa #sidebar{visibility:hidden!important}#ok-vaert{position:fixed;inset:0;z-index:60}';
const STIL_SKAL = '.scene.okscene{padding:0!important;margin:0!important;max-width:none!important;min-width:0}#okhost{display:block;min-width:0}';
const STIL = `
:host{--ink:#14121f;--ink2:#55526b;--ink3:#8683a0;--line:#eceaf4;--vio:#6C4FE0;--vio2:#B9A8FF;--teal:#1B9AAA;--amber:#C77D0A;
  --good:#12805c;--bad:#c9304a;--warn:#a8660a;--card:#fff;--soft:#f6f4fc;--rail:68px}
*{box-sizing:border-box}
.okrod{margin:0;background:#050508;min-height:100%;color:#F3F3F7;font:400 14.5px/1.5 Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
button,select,input,textarea{font:inherit;color:inherit}
button{cursor:pointer}
:focus-visible{outline:2px solid var(--vio2);outline-offset:2px}
/* sidemenu: foldet ind til en skinne, folder ud når musen er over */
.side{position:fixed;left:0;top:0;bottom:0;z-index:30;width:var(--rail);overflow:hidden;background:rgba(10,10,16,.94);border-right:1px solid rgba(255,255,255,.07);padding:20px 12px;transition:width .28s cubic-bezier(.2,.8,.2,1),box-shadow .28s;white-space:nowrap}
.side:hover,.side:focus-within{width:252px;overflow-y:auto;box-shadow:30px 0 60px -20px rgba(0,0,0,.7)}
.logo{display:flex;gap:12px;align-items:center;padding:0 2px 20px}
.logo i{flex:0 0 40px;height:40px;border-radius:11px;background:linear-gradient(135deg,#1d3a2a,#0f1f17);display:grid;place-items:center;font-style:normal;color:#b7e08a;font-size:19px}
.logo small{display:block;font:600 10.5px/1 Inter;letter-spacing:.16em;color:#A3A3BA;text-transform:uppercase;margin-bottom:5px}
.logo b{font:700 19px/1 "Inter Tight",sans-serif}
.nav a{display:flex;align-items:center;gap:14px;height:42px;padding:0 11px;border-radius:12px;color:#fff;text-decoration:none;font:500 14px/1 Inter;opacity:.55}
.nav a svg{flex:0 0 20px}
.nav a span,.logo div{opacity:0;transition:opacity .2s}.side:hover .nav a span,.side:focus-within .nav a span,.side:hover .logo div,.side:focus-within .logo div{opacity:1}
.nav a.on{opacity:1;background:rgba(255,255,255,.1)}
.nav .sub{display:none;margin:4px 0 8px 20px;padding-left:12px;border-left:1px solid rgba(255,255,255,.12);flex-direction:column;gap:1px}
.side:hover .sub,.side:focus-within .sub{display:flex}
.nav .sub button{all:unset;cursor:pointer;display:flex;justify-content:space-between;align-items:center;height:32px;padding:0 10px;border-radius:9px;font:500 13px/1 Inter;color:#cfcfe0}
.nav .sub button:hover{background:rgba(255,255,255,.05)}
.nav .sub button.on{background:rgba(185,168,255,.16);color:#fff}
.nav .sub .n{font:600 11px/1 "JetBrains Mono",monospace;color:#B9A8FF}
.main{margin-left:var(--rail);min-width:0;position:relative;min-height:100vh;background:linear-gradient(180deg,#050508 0,#0b0820 190px,#1d1650 400px,#4a3c9c 620px,#9a8dd0 860px,#d6cfee 1120px,#e4dff4 100%)}
.aur{position:absolute;inset:0 0 auto 0;height:620px;pointer-events:none;background:radial-gradient(760px 340px at 80% 4%,rgba(124,92,240,.42),transparent 70%),radial-gradient(620px 300px at 10% 34%,rgba(227,90,200,.13),transparent 70%),radial-gradient(520px 260px at 48% 70%,rgba(77,141,255,.14),transparent 70%)}
.wrap{position:relative;max-width:1380px;margin:0 auto;padding:24px clamp(16px,3vw,44px) 110px}
.top{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between}
.eyebrow{font:600 12px/1.2 Inter;letter-spacing:.14em;text-transform:uppercase;color:#A3A3BA}
.live{display:inline-flex;gap:8px;align-items:center;font:500 11px/1 "JetBrains Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#cfcfe0;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:8px 14px}
.live i{width:7px;height:7px;border-radius:50%;background:#F2C46B}
.tabs{display:flex;gap:4px;padding:5px;border-radius:999px;background:rgba(255,255,255,.07);margin:18px 0 0;overflow-x:auto;max-width:100%;scrollbar-width:none}
.tabs button{all:unset;cursor:pointer;white-space:nowrap;display:inline-flex;gap:8px;align-items:center;height:38px;padding:0 15px;border-radius:999px;font:500 14px/1 Inter;color:#dcdcea}
.tabs button.on{background:rgba(255,255,255,.16);color:#fff;font-weight:600}
.tabs .n{font:600 11px/1 "JetBrains Mono",monospace;background:rgba(255,255,255,.12);border-radius:999px;padding:4px 7px;color:#fff}
.tabs .n.r{color:#FF9BA6}
.hero{padding:46px 0 26px;max-width:920px}
.hero h1{margin:14px 0 14px;font:700 clamp(34px,5vw,58px)/.96 "Inter Tight",sans-serif;letter-spacing:-.04em;color:#ECECF2;text-wrap:balance}
.hero p{margin:0;font-size:15.5px;color:#b9b9cf;max-width:740px}
.hero p b{color:#fff;font-weight:600}
.calc{display:grid;grid-template-columns:auto auto;justify-content:start;gap:7px 34px;font-size:15px;color:#c9c5e6;margin-top:4px;font-variant-numeric:tabular-nums}
.calc span:nth-child(even){text-align:right;color:#fff;font-weight:600}
.calc .st{color:#fff;font-weight:700;border-top:1px solid rgba(255,255,255,.22);padding-top:7px}
.calc .lt{font-size:13px;color:#a9a4cc}.calc .lt+span{font-size:13px;color:#c9c5e6;font-weight:500}
.hero2{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:28px;align-items:center}
.hero2 .hero{padding-bottom:20px}
.glass{background:linear-gradient(152deg,rgba(255,255,255,.11),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.12);border-radius:22px;backdrop-filter:blur(14px);padding:18px 20px;min-width:0}
.gk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,178px),1fr));gap:12px;margin:6px 0 22px}
.gk .l{font:600 10.5px/1.25 Inter;letter-spacing:.14em;text-transform:uppercase;color:#b9b3dc}
.gk .v{font:700 27px/1.15 "Inter Tight",sans-serif;letter-spacing:-.03em;margin-top:8px;color:#fff}
.gk .u{font-size:12.5px;color:#c9c5e6;margin-top:3px}
.dchip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font:600 11.5px/1.4 Inter;white-space:nowrap}
.dchip.g{background:rgba(111,227,165,.16);color:#8ff0bd}.dchip.r{background:rgba(255,106,120,.18);color:#ffa2ab}.dchip.n{background:rgba(255,255,255,.1);color:#d8d5ee}
.grid{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.ro{grid-template-columns:minmax(0,1fr)}
.g2{grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))}
.g3{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
.g4{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.card{background:var(--card);color:var(--ink);border-radius:24px;padding:22px 26px 24px;box-shadow:0 30px 60px -34px rgba(20,10,60,.55);min-width:0}
.card.pad0{padding-left:0;padding-right:0}.card.pad0>.ch,.card.pad0>.note{padding-left:26px;padding-right:26px}
.ch{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-bottom:14px}
.ch .t{font:700 11px/1.2 Inter;letter-spacing:.16em;text-transform:uppercase;color:var(--ink)}
.ch .c{font:600 11px/1 "JetBrains Mono",monospace;background:var(--soft);border-radius:7px;padding:5px 8px}
.ch .s{font-size:13px;color:var(--ink2);flex:1 1 200px}
.ch .r{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
h2.big{margin:0 0 4px;font:800 clamp(24px,3vw,34px)/1 "Inter Tight",sans-serif;letter-spacing:-.035em}
.kpi .l{font:600 11px/1.2 Inter;letter-spacing:.14em;text-transform:uppercase;color:var(--ink3)}
.kpi .v{font:700 30px/1.15 "Inter Tight",sans-serif;letter-spacing:-.03em;margin-top:8px}
.kpi .u{font-size:12.5px;color:var(--ink2);margin-top:2px}
.row{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--line);width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left}
button.row:hover{background:var(--soft)}
.row:first-of-type{border-top:0}
.ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--soft);font-size:17px}
.ic.a{background:#fbf0dc}.ic.r{background:#fde7ea}.ic.g{background:#dff5ec}.ic.v{background:#ece7fd}
.row .a b{display:block;font:600 14.5px/1.3 Inter}
.row .a span{display:block;font:500 12.5px/1.35 Inter;color:var(--ink2);overflow:hidden;text-overflow:ellipsis}
.row .z{text-align:right;font:600 14px/1.3 Inter;white-space:nowrap}
.row .z small{display:block;font:500 12px/1.3 Inter;color:var(--ink3)}
.good{color:var(--good)}.bad{color:var(--bad)}.warn{color:var(--warn)}.dim{color:var(--ink3)}
.mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12.5px}
.pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 9px;font:600 11.5px/1.3 Inter;background:var(--soft);color:var(--ink2);white-space:nowrap}
.pill.a{background:#fbf0dc;color:#8a5407}.pill.r{background:#fde7ea;color:#a8243b}.pill.g{background:#dff5ec;color:#0d6b4c}.pill.v{background:#ece7fd;color:#4b34b8}.pill.t{background:#dcf2f4;color:#0f6a76}
.seg{display:inline-flex;gap:3px;padding:3px;border-radius:999px;background:var(--soft);flex-wrap:wrap}
.seg button{all:unset;cursor:pointer;padding:6px 13px;border-radius:999px;font:500 13px/1.2 Inter;color:var(--ink2);white-space:nowrap}
.seg button.on{background:#fff;color:var(--ink);font-weight:600;box-shadow:0 2px 8px -3px rgba(20,10,60,.35)}
.seg.dk{background:rgba(255,255,255,.1)}.seg.dk button{color:#dcdcea;padding:9px 18px;font-size:14px}.seg.dk button.on{background:#fff;color:var(--ink)}
.f{height:34px;border:1px solid #dcd8ea;border-radius:10px;background:#fff;padding:0 10px;font-size:13px;color:var(--ink);max-width:100%}
.f.s{height:30px;font-size:12.5px;padding:0 6px;border-radius:8px}
td select.f.s{width:auto;max-width:200px}
.f.ch2{border-color:#C77D0A;background:#fffaf0}
.btn{border:0;border-radius:10px;height:34px;padding:0 14px;font:600 13px/1 Inter;background:var(--vio);color:#fff}
.btn.l{background:var(--soft);color:var(--ink)}
.sc{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
th{font:600 10.5px/1.2 Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);text-align:right;padding:8px 10px;white-space:nowrap;border-bottom:1px solid var(--line)}
td{padding:8px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid #f3f1f8}
th:first-child,td:first-child{text-align:left;padding-left:26px}th:last-child,td:last-child{padding-right:26px}
th.l,td.l{text-align:left}
tr.sum td{font-weight:700;background:#faf9fd;border-top:1px solid #dcd8ea}
tr.klik{cursor:pointer}tr.klik:hover td{background:var(--soft)}
td.neg{color:var(--bad)}td.est{font-style:italic;color:var(--warn)}
td.wrapc{white-space:normal;min-width:240px;max-width:380px;text-align:left}
th button{all:unset;cursor:pointer;letter-spacing:inherit}
.note{font-size:12.5px;color:var(--ink2);margin:14px 0 0;line-height:1.55}
.kilder{display:flex;flex-wrap:wrap;gap:6px 8px;margin:18px 0 -26px;font:500 11.5px/1.3 Inter;color:#b9b9cf}.kilder>span{border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:3px 10px;white-space:nowrap}.kilder>span b{color:#fff;font-weight:600}.kilder>.lv{border-color:rgba(73,201,150,.55)}.kilder>.gl{border-color:rgba(240,170,60,.7);color:#f5d7a0}.kilder>.fx{border-color:rgba(240,90,110,.8);color:#ffc2cc}
.lg{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:12.5px;color:var(--ink2)}
.lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.lg b{color:var(--ink);font-weight:600}
.chart{position:relative}
.chart svg{display:block;width:100%;height:auto;overflow:visible}
.chart text{font:500 11px Inter;fill:#8683a0}
.chart text.vl{font:600 10.5px Inter;fill:#14121f}
.chart text.vl{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
.chart.dk text{fill:#c9c5e6;font-size:12px}.chart.dk text.vl{fill:#fff;stroke:#1d1650;stroke-width:4px;font-size:11px}
.chart text.df{font:700 12px Inter}
.glass.hg{padding:24px 26px}.hgh{display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:space-between;align-items:center;margin-bottom:14px}.hgl{display:flex;gap:14px;font-size:12.5px;color:#e6e3f5}.hgl i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.hsum{margin:0 0 16px!important}
.chart.dk text.el{font:700 13px Inter;fill:#fff;paint-order:stroke;stroke:#1d1650;stroke-width:5px;stroke-linejoin:round}
.hero2{margin-top:26px}.hsum{display:flex;flex-wrap:wrap;gap:8px 26px;margin:4px 0 12px}.hsum div{font-size:12.5px;color:#c9c5e6}.hsum b{display:block;font:700 22px/1.2 "Inter Tight";color:#fff;letter-spacing:-.02em}
.tip{position:absolute;pointer-events:none;background:#14121f;color:#fff;border-radius:10px;padding:8px 11px;font-size:12.5px;line-height:1.5;white-space:nowrap;opacity:0;transition:opacity .12s;z-index:5;border:1px solid rgba(255,255,255,.14)}
.tip b{font-weight:600}.tip i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px}
/* månedsfliser */
.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:10px}
.mf{border-radius:16px;padding:12px 14px;background:var(--soft);min-width:0;position:relative;overflow:hidden}
.mf .m{display:flex;justify-content:space-between;align-items:center;font:700 11px/1 Inter;letter-spacing:.13em;text-transform:uppercase;color:var(--ink2)}
.mf .v{font:700 21px/1.15 "Inter Tight";letter-spacing:-.02em;margin:8px 0 6px}
.mf dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:12px;color:var(--ink2)}
.mf dt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mf dd{margin:0;text-align:right;white-space:nowrap;color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
.mf .bar{height:5px;border-radius:3px;background:#e4dff4;margin-top:9px;overflow:hidden}.mf .bar i{display:block;height:100%;border-radius:3px}
.mf.fr{background:repeating-linear-gradient(135deg,#f6f4fc 0 8px,#efecf8 8px 16px)}
/* kontotabel som rækker (ingen vandret rul) */
.kt{font-variant-numeric:tabular-nums}
.kr{display:grid;gap:0 12px;align-items:center;padding:8px 26px;border-top:1px solid #f1eff7;font-size:13px;min-height:42px}
.kr>*{min-width:0}
.kr .n{text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kr.hd{border-top:0;padding-top:2px;padding-bottom:8px;min-height:0;font:600 10.5px/1.25 Inter;letter-spacing:.09em;text-transform:uppercase;color:var(--ink3)}
.kr.hd .n{white-space:normal}
.kr.sek{background:#faf9fd;border-top:1px solid #e6e2f1;font-weight:700;font-size:13.5px}
.kr.sek .nm{display:flex;align-items:center;gap:10px}
.kr.sek .dot{width:10px;height:10px;border-radius:3px;flex:none}
.kr.bd{background:#14121f;color:#fff;font-weight:700;font-size:14px;border-top:0;margin:8px 14px;padding:12px 14px;border-radius:14px}
.kr.bd .dim{color:#b9b3dc}.kr.bd .n[style]{color:#7fd9e3!important}.kr.bd .fill{background:rgba(255,255,255,.16)}.kr.bd .mk{background:#fff}
#side [id^=sk-]{scroll-margin-top:16px}
button.kr{width:100%;border-left:0;border-right:0;border-bottom:0;background:none;text-align:left;color:inherit}
button.kr:hover{background:#faf9fd}
.kr .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kr .nm .mono{color:var(--ink3);margin-right:8px}
.kr.tom{color:var(--ink3)}
.kb{--k:minmax(170px,1.7fr) 96px repeat(4,minmax(74px,.62fr)) minmax(110px,.9fr) minmax(74px,.62fr) minmax(88px,.7fr);grid-template-columns:var(--k)}
.km{grid-template-columns:minmax(200px,2.4fr) repeat(12,minmax(0,1fr)) minmax(56px,1fr);font-size:12px;gap:0 4px}
.km .n{padding:3px 2px;border-radius:5px}
.km .n.bk{color:#0f6a76;background:#e9f6f7}.km .n.sk{color:#8683a0;font-style:italic;background:repeating-linear-gradient(135deg,#f6f4fc 0 5px,#efecf8 5px 10px)}
.ks{grid-template-columns:minmax(170px,1.6fr) repeat(3,minmax(90px,.7fr)) minmax(120px,1fr)}
.kr.ks.kq{grid-template-columns:minmax(170px,1.6fr) repeat(5,minmax(84px,.7fr))}
.fill{height:10px;border-radius:5px;background:#eeebf6;display:flex;overflow:hidden;position:relative}
.fill i{display:block;height:100%}
.fillw{position:relative;padding:4px 0}
.fillw .mk{position:absolute;top:0;bottom:0;width:2px;background:#14121f;border-radius:1px}
.det{padding:6px 26px 16px;background:#faf9fd;border-top:1px solid #f1eff7}
.det .mgrid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}
.det .mf{padding:8px 10px;border-radius:11px;background:#fff}
.det .mf .v{font-size:15px;margin:5px 0 2px}
.det button.mf{all:unset;box-sizing:border-box;cursor:pointer;padding:8px 10px;border-radius:11px;background:#fff;display:block}.det button.mf:hover{box-shadow:0 0 0 2px #d9d0f7}.det button.mf.on{background:#14121f;color:#fff}.det button.mf.fr{background:repeating-linear-gradient(135deg,#fff 0 8px,#f4f1fc 8px 16px)}.det .mf .x{font-size:11.5px;color:var(--ink3);line-height:1.35}.det button.mf.on .x,.det button.mf.on .m{color:#cfcbe6}.det button.mf:focus-visible{outline:2px solid var(--vio)}
.wf{display:grid;grid-template-columns:minmax(130px,auto) minmax(0,1fr) auto;gap:8px 14px;align-items:center;font-size:13.5px}
.wf .tr{height:22px;border-radius:6px;background:#f3f1f9;position:relative;overflow:hidden}
.wf .tr i{position:absolute;top:0;bottom:0;border-radius:6px}
.wf b{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.wf .res{font-weight:700}
.ph{border:1.5px dashed #cfc8e8;background:rgba(255,255,255,.55);box-shadow:none}
.person{display:flex;gap:12px;align-items:center;margin-bottom:10px}
.person i{width:44px;height:44px;border-radius:50%;background:#14121f;color:#fff;display:grid;place-items:center;font:700 14px Inter;font-style:normal}
#toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#14121f;color:#fff;border-radius:12px;padding:11px 18px;font-size:13.5px;opacity:0;transition:opacity .2s;z-index:50;max-width:92vw;box-shadow:0 20px 40px -18px #000;pointer-events:none}

/* resultatopgørelsen: ét roligt kort pr. sektion */
.ro{display:grid;gap:14px}
.roh{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;padding:6px 6px 2px}
.roh h2{margin:0;font:700 26px/1.1 "Inter Tight",sans-serif;letter-spacing:-.03em;color:var(--ink)}
.roh .lg{color:var(--ink2)}
.sekc{background:#fff;color:var(--ink);border-radius:28px;padding:30px 34px 22px;box-shadow:0 30px 60px -38px rgba(20,10,60,.5)}
.sekh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 24px;align-items:end;margin-bottom:18px}
.sekh .sn{display:flex;align-items:center;gap:12px;font:700 22px/1.1 "Inter Tight",sans-serif;letter-spacing:-.02em;color:var(--ink)}
.sekh .sn i{width:10px;height:10px;border-radius:50%;flex:none}
.sekh .st{font:700 30px/1.05 "Inter Tight",sans-serif;letter-spacing:-.035em;margin-top:10px}
.sekh .ss{font-size:13px;color:var(--ink3);margin-top:6px}
.sekh .ss b{color:var(--ink2);font-weight:600}
.sekh .sr{text-align:right}
.sekh .sv{font:700 34px/1 "Inter Tight",sans-serif;letter-spacing:-.04em}
.sekh .sb{grid-column:1/-1;margin-top:10px}
.sekh .fill{height:6px;border-radius:3px}.sekh .fillw{padding:5px 0}
.ka{display:grid;grid-template-columns:minmax(0,2fr) minmax(84px,.7fr) minmax(96px,.8fr) minmax(90px,150px) minmax(84px,.7fr) minmax(104px,.9fr);gap:0 20px;align-items:center;width:100%;min-height:50px;padding:6px 10px;margin:0 -10px;border:0;border-top:1px solid #f1eff7;background:none;color:inherit;text-align:left;font-size:14px;border-radius:0;font-variant-numeric:tabular-nums;box-sizing:content-box}
button.ka{cursor:pointer}button.ka:hover{background:#faf9fd;border-radius:12px;border-top-color:transparent}
.ka>*{min-width:0}
.ka .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ka .nm .mono{color:#b3afc8;margin-right:12px;font-size:12px}
button.ka .nm:before,button.kr.ks .nm:before{content:"›";display:inline-block;width:14px;color:#b3afc8;transition:transform .2s;font-size:15px}
button.ka[aria-expanded=true] .nm:before,button.kr.ks[aria-expanded=true] .nm:before{transform:rotate(90deg);color:var(--vio)}
button.ka[aria-expanded=true]{background:#f6f4fc;border-radius:12px;border-top-color:transparent}
.ka .n{text-align:right;white-space:nowrap}
.ka .n.q{color:var(--ink3);font-size:13px}
.ka .n.fv{font-weight:600}
.ka .av{text-align:right;font-size:12.5px;font-weight:600;white-space:nowrap}
.ka.hd{min-height:0;padding-top:0;padding-bottom:8px;border-top:0;font:600 10px/1.2 Inter;letter-spacing:.14em;text-transform:uppercase;color:#a8a4bf}
.ka.tom{min-height:38px;color:#b3afc8;font-size:13px}.ka.tom .n.fv{font-weight:400}
.ka .fill{height:4px;border-radius:2px;background:#f0edf8}.ka .fillw{padding:5px 0}.ka .fillw .mk{width:1.5px;background:#8683a0}
.band{border-radius:28px;padding:26px 34px;color:#fff;background:radial-gradient(520px 200px at 88% 0,rgba(185,168,255,.35),transparent 70%),linear-gradient(135deg,#17123a,#2c1f73 60%,#3d2c94);box-shadow:0 30px 60px -34px rgba(20,10,60,.7);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 24px;align-items:end}
.band .sn{font:700 22px/1.1 "Inter Tight",sans-serif;letter-spacing:-.02em;color:#fff}
.band .st{font:700 30px/1.05 "Inter Tight",sans-serif;letter-spacing:-.035em;margin-top:10px}
.band .ss{font-size:13px;color:#cfc8f2;margin-top:6px}.band .ss b{color:#fff;font-weight:600}
.band .sr{text-align:right}.band .sv{font:700 40px/1 "Inter Tight",sans-serif;letter-spacing:-.04em}
.band .sb{grid-column:1/-1;margin-top:10px}.band .fill{height:6px;border-radius:3px;background:rgba(255,255,255,.16)}.band .fillw .mk{background:#fff}
.band .km{color:#fff;padding:0;border:0;min-height:0}.band .km .n.bk{background:rgba(127,217,227,.2);color:#b6f0f6}.band .km .n.sk{background:rgba(255,255,255,.1);color:#d8d5ee}
.sekc .kr{padding-left:0;padding-right:0}.sekc .det{margin:0 -34px;padding-left:34px;padding-right:34px}
@media (max-width:1100px){.ka{grid-template-columns:minmax(0,1.7fr) minmax(80px,.7fr) minmax(90px,.8fr) minmax(80px,.7fr) minmax(100px,.9fr)}.ka .x1{display:none}}
@media (max-width:860px){.sekc,.band{padding:22px 18px 16px;border-radius:22px}.sekh .sv,.band .sv{font-size:26px}.sekh .st,.band .st{font-size:22px}.ka{grid-template-columns:minmax(0,1.5fr) minmax(76px,.8fr) minmax(86px,.9fr);gap:0 12px}.ka .x1,.ka .x2{display:none}.sekc .det{margin:0 -18px;padding-left:18px;padding-right:18px}}
@media (max-width:1180px){.kb{--k:minmax(150px,1.6fr) repeat(4,minmax(70px,.62fr)) minmax(74px,.62fr) minmax(84px,.7fr)}.kb .x1{display:none}.km{font-size:11px}}
@media (max-width:860px){:host{--rail:0px}.side{display:none}.hero{padding:30px 0 18px}.hero2{grid-template-columns:minmax(0,1fr)}.card{padding:18px 18px 20px;border-radius:20px}.card.pad0>.ch,.card.pad0>.note{padding-left:18px;padding-right:18px}th:first-child,td:first-child{padding-left:18px}
  .kr{padding-left:18px;padding-right:18px}.kb{--k:minmax(0,1.5fr) repeat(3,minmax(62px,.7fr))}.kb .x1,.kb .x2{display:none}.ks{grid-template-columns:minmax(0,1.4fr) repeat(3,minmax(64px,.7fr))}.ks .x2{display:none}.kr.ks.kq{grid-template-columns:minmax(0,1.4fr) repeat(3,minmax(64px,.7fr))}.det{padding-left:18px;padding-right:18px}.kr.bd{margin:8px 8px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

/* i Panda: Pandas egen sidemenu bruges — prototypens skinne er skjult, fanerne er undermenuen */
:host{--rail:0px;display:block}
.side{display:none!important}
.main{margin-left:0;min-height:100vh}
.tabs{position:sticky;top:10px;z-index:20;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);background:rgba(20,16,44,.62)}
.gl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.gl button{all:unset;cursor:pointer;font:500 11px/1 "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:#cfcfe0;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:8px 12px}
.gl button:hover{background:rgba(255,255,255,.08)}
.fk{font-size:12px;line-height:1.4;color:var(--ink3);margin-top:4px;max-width:520px}
.live.fejl i{background:#ff6b81}.live.ok i{background:#5fd39a}
/* R1135 · Interne balancer */
.ibset{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:28px;padding:26px 28px;border-radius:22px;background:linear-gradient(135deg,#231a52 0%,#3b2a8c 60%,#5a3fd0 100%);color:#fff;box-shadow:0 18px 40px -22px rgba(40,20,120,.7)}
.ibbig{font:700 46px/1 'Inter Tight';letter-spacing:-.03em;margin:14px 0 6px}
.ibhv{font:600 16px/1.3 Inter;color:#e6e0ff}
.ibreg{display:grid;grid-template-columns:1fr auto;gap:6px 18px;margin-top:20px;font-size:13.5px;color:#cfc6ff;max-width:320px}.ibreg b{color:#fff;text-align:right}
.ibreg span:nth-last-child(2),.ibreg b:last-child{border-top:1px solid rgba(255,255,255,.2);padding-top:6px}
.ibmh{font:600 11px/1.2 Inter;letter-spacing:.1em;text-transform:uppercase;color:#cfc6ff;margin-bottom:10px}
.ibmod{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;padding:11px 14px;margin-bottom:8px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}
.ibmod:hover{background:rgba(255,255,255,.12)}.ibmod.on{background:#fff;color:var(--ink);border-color:#fff}
.ibmod small{display:block;font-size:12px;line-height:1.35;opacity:.75;margin-top:2px}.ibmod b{font-size:14px}
.ibml{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.16);font-weight:700}.ibmod.on .ibml{background:var(--vio);color:#fff}
.ibma{text-align:right;font:700 17px/1.1 'Inter Tight'}.ibma small{font:500 11px Inter;opacity:.7}
.ibnote{font-size:12.5px;color:#cfc6ff;margin:6px 0 0;line-height:1.45}.ibnote b{color:#fff}
.ibafr{margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--soft);font-size:14px;line-height:1.5}
.ibmtab{overflow-x:auto}.ibmtab table{width:100%;border-collapse:collapse;font-size:13.5px}.ibmtab th{font:600 10.5px/1.2 Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}
.ibmtab td{padding:9px 10px;border-bottom:1px solid var(--line)}.ibmtab .n{text-align:right;font-variant-numeric:tabular-nums}.ibmtab tfoot td{font-weight:700;border-bottom:0;border-top:2px solid #dcd8ea}
.ibmrow{cursor:pointer}.ibmrow:hover td{background:#faf9fe}.ibmdet td{padding:0 6px 10px;background:#fbfaff}.ibmdet .ibr:first-child{border-top:0}
.ibpk{display:grid;gap:12px}
.ibpb{border:1px solid var(--line);border-radius:16px;padding:4px 18px;background:#fff;min-width:0}
.ibph{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:14px auto minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;padding:14px 0}.ibph>b{font:700 22px/1.1 'Inter Tight';letter-spacing:-.02em;white-space:nowrap}.ibph .ibtk{font-size:15px;color:var(--ink)}
.ibpo{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:var(--ink3);padding:12px 2px 4px;border-top:1px solid var(--line)}
.ibpg{border-top:1px solid var(--line)}.ibpo+.ibpg{border-top:0}
.ibpgh{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:14px auto minmax(0,1fr) 110px;gap:12px;align-items:center;width:100%;padding:11px 2px;font-size:14px}.ibpgh:hover,.ibph:hover{background:#faf9fe}
.ibpgh>b{font-weight:600;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.ibpn{font-weight:500}
.ibpl{background:#fbfaff;border-radius:12px;padding:0 10px;margin:0 0 10px}.ibpl .ibr:first-child{border-top:0}
.ibmm{border-top:1px solid var(--line)}.ibmm0{display:flex;justify-content:space-between;padding:11px 4px;font-size:13.5px;color:var(--ink3)}
.ibmh2{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:18px 100px auto minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;padding:11px 4px}.ibmh2:hover{background:#faf9fe}
.ibrm{grid-template-columns:58px minmax(0,1fr) 200px 110px 104px}.ibrm .ibt b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ibt small.ibsm{display:flex;gap:8px;align-items:center;overflow:visible}.ibsmt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ibsm .ibdlink{flex:none}
.ibovh{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:10px;font-size:13px}.ibovh .dim{display:block;margin-top:2px;font-size:12px}.ibovb{text-align:right;font-size:15px;white-space:nowrap}
.ibovr{display:grid;grid-template-columns:28px minmax(0,1fr) 230px 110px 104px;gap:10px;align-items:center;padding:8px 6px;border-top:1px solid #e2dcff;font-size:13px}.ibovhd{border-top:0;font:600 10.5px/1.2 Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);padding-bottom:4px}.ibovnu{background:#fff;border-radius:10px;border-top-color:transparent;box-shadow:0 0 0 1px #cfc6ff}
.ibdlink{color:var(--vio);cursor:pointer;font-weight:600}.ibdlink:hover{text-decoration:underline}
.ibdtag{display:inline-block;background:#ece7fd;color:#4b36b8;border-radius:6px;padding:1px 6px;font-weight:600;margin-right:4px}
.ibdelr{box-shadow:inset 3px 0 0 #cfc6ff;padding-left:8px}
.ibded{margin:6px 0 12px;padding:14px 16px;border-radius:14px;background:#f7f5ff;border:1px solid #e2dcff}
.ibdh{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:10px;font-size:13px}
.ibdr{display:grid;grid-template-columns:22px minmax(0,1fr) 190px 150px 90px 110px auto;gap:8px;align-items:center;padding:5px 0}
.ibdn{font:700 12px Inter;color:var(--ink3);text-align:center}.ibnum{text-align:right;background:#fff;border-color:#e2deef;margin-left:0}
.ibdb{display:flex;gap:4px}.ibdb .btn,.ibdf .btn{padding:5px 10px;font-size:12px}
.ibdf{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:10px;font-size:13px;font-weight:600}
.ibsek{font:700 11px/1.2 Inter;letter-spacing:.12em;text-transform:uppercase;color:var(--ink3);margin:14px 4px -4px}
.ibtiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.ibtile{cursor:pointer;transition:transform .12s,box-shadow .12s;color:var(--ink);background:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 1px 0 var(--line),0 8px 24px -18px rgba(30,20,80,.35)}
.ibtk{display:flex;align-items:center;gap:8px;font:600 13px Inter;color:var(--ink2)}.ibtk i{font:700 10.5px/1 Inter;font-style:normal;color:#fff;padding:5px 7px;border-radius:7px}
.ibtv{font:700 26px/1.1 'Inter Tight';letter-spacing:-.02em;margin:10px 0 4px}
.ibbar{color:var(--ink);position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);box-shadow:0 6px 20px -14px rgba(30,20,80,.4)}
.ibtur{color:var(--ink);background:#fff;border-radius:18px;box-shadow:0 1px 0 var(--line),0 8px 24px -20px rgba(30,20,80,.35);overflow:hidden}
.ibtur.ibwarn{box-shadow:0 0 0 2px #f3c3cb}
.ibh{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:18px minmax(0,1fr) auto auto;gap:14px;align-items:center;width:100%;padding:14px 18px}
.ibh:hover{background:#faf9fe}.ibch{color:var(--ink3)}
.ibn b{font-size:15px}.ibn small{display:block;color:var(--ink3);font-size:12px;margin-top:2px}
.ibcs{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.ibc{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink2);background:var(--soft);border-radius:999px;padding:3px 9px}.ibc i{width:8px;height:8px;border-radius:50%}.ibc b{color:var(--ink)}
.ibsum{font:700 17px 'Inter Tight';min-width:90px;text-align:right}
.ibl{border-top:1px solid var(--line);padding:2px 18px 10px}
.ibr{display:grid;grid-template-columns:58px minmax(0,1fr) 220px 160px 104px;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:13px}
.ibr.ibhd{border-top:0;font:600 10.5px/1.2 Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);padding:10px 0 4px}
.ibr.ibny{background:#fff7f8;margin:0 -18px;padding-left:18px;padding-right:18px}
.ibd{color:var(--ink3)}
.ibt{min-width:0}.ibt small{display:block;color:var(--ink3);font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ibin{all:unset;box-sizing:border-box;width:100%;padding:5px 8px;margin-left:-8px;border-radius:8px;border:1px solid transparent;font:500 13.5px/1.3 Inter;color:var(--ink)}
.ibin:hover{border-color:#e2deef}.ibin:focus{border-color:var(--vio);background:#fff;box-shadow:0 0 0 3px #ece7fd}
.ibtu{font-weight:400;font-size:12.5px;color:var(--ink2);margin-left:0;background:var(--soft)}
.ibsw{position:relative;display:block}.ibsw::before{content:'';position:absolute;left:10px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:var(--c);pointer-events:none}
.ibsel{width:100%;height:32px;border:1px solid #dcd8ea;border-radius:10px;background:#fff;padding:0 8px 0 28px;font:500 13px Inter;color:var(--ink);cursor:pointer}
.ibb{text-align:right}.ibb small{display:block;color:var(--ink3);font-size:11.5px}
.ibtile:hover{transform:translateY(-2px);box-shadow:0 1px 0 var(--line),0 14px 28px -16px rgba(30,20,80,.5)}.ibtl{margin-top:8px;font-size:12px;font-weight:600;color:var(--vio)}
@media (max-width:1100px){.ibset{grid-template-columns:1fr}.ibtiles{grid-template-columns:repeat(2,minmax(0,1fr))}.ibr{grid-template-columns:52px minmax(0,1fr) 150px 140px 90px}.ibcs{display:none}}
`;
const HTML = `<div class="okrod"><aside class="side" hidden><nav class="nav" id="nav"></nav></aside><div class="main"><div class="aur"></div><div class="wrap"><div class="top"><div class="eyebrow" id="dato"></div><span class="gl"><button data-gl="viewFinance">Kundebetalinger</button><button data-gl="viewVendorPay">Vendor payments</button><button data-gl="viewGennemgang">Gennemgang</button><span class="live ok" id="okstat"><i></i><span id="okstatt">Rettelser gemmes</span></span></span></div><div class="tabs" id="tabs" role="tablist"></div><div id="side"><div class="hero"><div class="eyebrow">Økonomi</div><h1>Henter tallene …</h1></div></div></div></div><div id="toast" role="status"></div></div>`;

/* ═══ DATA: samme form som prototypens data.json — bygget fra tabellerne ═══ */
async function alle(tabel, orden){
  let ud = [], fra = 0;
  for(;;){ const r = await db.from(tabel).select('*').order(orden).range(fra, fra + 999);
    if(r.error) throw new Error(tabel + ': ' + r.error.message);
    ud = ud.concat(r.data || []); if(!r.data || r.data.length < 1000) break; fra += 1000; }
  return ud;
}
const tal = v => v == null ? v : +v;
function stamme(f){ return String(f || '').split('/').pop().replace(/\.[A-Za-z0-9]{2,5}$/, ''); }
function byg(b, r, bu, a, g, ref, tr, nbl, er, live, vbp){
  const R = {}; (ref || []).forEach(x => { R[x.noegle] = x; });
  const P = k => (R[k] && R[k].payload) || null;
  const navn = {}; (tr || []).forEach(t => { const c = t && t.customers; if(c && t.id) navn[t.id] = ((c.last_name || '') + (c.first_name ? ', ' + c.first_name : '')).replace(/^, /, ''); });
  const solgt = P('solgt') || [], sn = {}; solgt.forEach(s => { sn[s.ref] = s.navn; });
  const sb = P('econ_saldobalance') || {}, ep = P('econ_posteringer') || {}, ub = P('bilag_ubrugte') || {};
  const mangler = ['solgt','econ_saldobalance','econ_posteringer','driftsbudget','kontonavne','vendor_payments_due'].filter(k => !P(k));
  if(mangler.length) throw new Error('Referencedata mangler i vk_reference: ' + mangler.join(', '));
  return {
    bank: b.map(l => ({ id: l.id, i: l.linje_nr, k: l.konto_kode, d: l.dato, t: l.tekst, b: tal(l.beloeb), v: l.valuta, dkk: tal(l.beloeb_dkk),
        s: l.dkk_kilde === 'fast kurs (skøn)' ? 1 : 0, ks: l.dkk_kilde || '', kat: l.kategori, gl: l.gl_konto, uk: /^uklart/i.test(l.note || '') ? String(l.note).replace(/^uklart:\s*/i, '').split(' · ')[0] : '', p: l.person, r: (l.rejser && l.rejser.length) ? l.rejser : null,
        bl: l.bilag_fil ? stamme(l.bilag_fil) : l.econ_bilag ? (l.econ_match === 'ca' ? '≈ ' : '') + 'e-conomic ' + l.econ_bilag : null,
        fil: l.bilag_fil || null, eb: l.econ_bilag || null, ret: !!l.rettet_at, mk: l.moms_kode || null, mv: tal(l.moms_dkk) || 0 }))
      .sort((x, y) => x.i - y.i),
    rejser: r.map(x => ({ id: x.id, trip_id: x.trip_id, aar: x.aar, ref_no: x.ref_no, afrejse: x.afrejse, omsaetning_dkk: tal(x.omsaetning_dkk), omsaetning_kilde: x.omsaetning_kilde,
        betalt_bank_dkk: tal(x.betalt_bank_dkk), udestaaende_dkk: tal(x.udestaaende_dkk), ikke_fundet_dkk: tal(x.ikke_fundet_dkk), foer_aar_dkk: tal(x.foer_aar_dkk),
        omkostning_dkk: tal(x.omkostning_dkk), db_dkk: tal(x.db_dkk), navn: navn[x.trip_id] || sn[x.ref_no] || '', br: x.branch || String(x.ref_no || '').slice(0, 2), kob_dolphin: tal(x.indkoeb_dolphin_dkk) })),
    bud: bu.map(x => ({ gruppe: x.gruppe, maaned: x.maaned, beloeb_dkk: tal(x.beloeb_dkk), kilde: x.kilde })),
    afk: a.map(x => ({ id: x.id, status: x.status, svar: x.svar, rejser: x.rejser, dolphin_dkk: tal(x.dolphin_dkk), bank_dkk: tal(x.bank_dkk), type: x.type, noegle: x.noegle, note: x.note })),
    gl: g, vp: P('vendor_payments_due'), solgt: solgt, econ: sb.econ || {}, saldo: sb.saldo || [], budget: P('driftsbudget'), kontonavn: P('kontonavne'),
    epost: ep.poster || [], epostTil: ep.til || '', bilagFra: ub.fra || AAR + '-07-01', bilagUbrugte: ub.filer || [], bilagFiler: ub.antal_filer || 0,
    nb: nbl || (P('nb_kurser') || {}).kurser || {}, nbLive: !!nbl, primo: (P('nb_kurser') || {}).primo || {},
    erst: (er || []).map(x => ({ i: x.linje_nr, b: -(+x.beloeb_dkk || 0) })), rejserLive: !!live,
    vbp: (vbp || []).map(x => ({ i: x.linje_nr, person: x.person, andel: tal(x.andel), b: +x.beloeb_dkk || 0, gruppe: x.gruppe || '', art: x.art || '', tur: x.tur || '', d: x.del_nr || 0 })),
    emoms: P('econ_moms') || null,
    kilder: (ref || []).map(x => ({ noegle: x.noegle, kilde: x.kilde, hentet: x.hentet_at, pr: (x.payload && !Array.isArray(x.payload) && (x.payload.pr || x.payload.til)) || null }))
  };
}
/* R1089: Nationalbankens dagskurser direkte fra databasen (hentes kl. 6 og 17). null → det gamle øjebliksbillede bruges. */
async function nbLive(){
  try{
    let ud = [], fra = 0;
    for(;;){ const r = await db.from('fx_rates_nationalbanken').select('rate_date,currency,rate_dkk').in('currency', ['NOK','USD','EUR','GBP'])
        .gte('rate_date', (AAR - 1) + '-12-01').order('rate_date').order('currency').range(fra, fra + 999);
      if(r.error) return null; ud = ud.concat(r.data || []); if(!r.data || r.data.length < 1000) break; fra += 1000; }
    const k = {}; ud.forEach(x => { const c = String(x.currency || '').trim(); if(x.rate_dkk != null) (k[c] = k[c] || {})[x.rate_date] = +x.rate_dkk; });
    return k.NOK ? k : null;
  }catch(e){ return null; }
}
/* R1089: rejserne i realtid. Fejler visningen, bruges øjebliksbilledet — så siden altid kan åbne. */
async function rejserLive(){
  const r = await db.from('v_resultat_rejse_live').select('*').eq('aar', AAR).order('afrejse');
  if(!r.error && r.data) return { live: true, data: r.data };
  const g = await db.from('vk_resultat_rejse').select('*').eq('aar', AAR).order('afrejse');
  if(g.error) throw new Error(g.error.message);
  return { live: false, data: g.data || [] };
}
async function hent(){
  const en = (q) => q.then(x => { if(x.error) throw new Error(x.error.message); return x.data || []; });
  const [b, rl, bu, a, g, ref, tr, nbl, er, vbp, kg, bsk, fb, bsp, kfo, kko, kku] = await Promise.all([
    alle('vk_bank_aar', 'linje_nr'),
    rejserLive(),
    en(db.from('vk_budget').select('*').eq('aar', AAR)),
    en(db.from('vk_resultat_afklaring').select('*').eq('aar', AAR).order('type').order('created_at')),
    db.from('gl_accounts').select('konto,navn').order('konto').then(x => x.data || []),
    en(db.from('vk_reference').select('*').eq('aar', AAR)),
    db.from('trips').select('id,customers(last_name,first_name)').gte('departure_date', AAR + '-01-01').lte('departure_date', AAR + '-12-31').then(x => x.data || [], () => []),
    nbLive(),
    db.from('vk_bank_fordeling').select('linje_nr,beloeb_dkk').eq('aar', AAR).ilike('metode', 'Erstatning%').then(x => x.error ? [] : (x.data || []), () => []),
    db.from('vk_bank_person').select('linje_nr,del_nr,person,andel,beloeb_dkk,gruppe,art,tur').eq('aar', AAR).order('linje_nr').then(x => x.error ? [] : (x.data || []), () => []),
    /* R1092: kortgebyr på kundebetalinger (Stripe m.fl.) — er ikke en banklinje, fordi udbyderen trækker det før udbetaling */
    db.from('payments').select('ref_no,settled_at,payment_date,merchant_fee_dkk,psp').eq('direction', 'ind').gt('merchant_fee_dkk', 0).then(x => x.error ? [] : (x.data || []), () => []),
    /* R1112: bankens egen slutsaldo pr. konto (kontoudtog med saldo) */
    db.from('v_bank_saldo_kontrol').select('*').then(x => x.error ? [] : (x.data || []), () => []),
    /* R1092: bevægelser til balancen — kundebetalinger, leverandørbetalinger og salgspris pr. rejse med afrejsedato */
    (async () => { try { let ud = [], fra = 0; for(;;){ const r = await db.from('v_balance_forudbetalt').select('art,dato,ref_no,afrejse,beloeb_dkk').order('dato').order('ref_no').range(fra, fra + 999); if(r.error) return []; ud = ud.concat(r.data || []); if(!r.data || r.data.length < 1000) break; fra += 1000; } return ud; } catch(_){ return []; } })(),
    /* R1137: kontrolsiden — bankens egen saldo pr. konto, fordelingen del for del, kortbetalinger undervejs */
    db.from('bank_saldo_punkt').select('konto_kode,dato,saldo,kilde_fil').order('dato').then(x => x.error ? [] : (x.data || []), () => []),
    db.from('v_kontrol_fordeling').select('linje_nr,dato,kategori,ref_no,beloeb_dkk,metode,note,har_rejse,afrejse').order('linje_nr').range(0, 4999).then(x => x.error ? null : (x.data || []), () => null),
    db.from('v_kontrol_kort').select('ref_no,payment_date,settled_at,amount_dkk').then(x => x.error ? null : (x.data || []), () => null),
    /* R1138: kursforskel på kundebetalinger — rejser i kroner, betalt i anden valuta */
    db.from('v_kontrol_kundekurs').select('ref_no,payment_ref,dato,banklinje,amount_dkk,banking_deposit_dkk,kursforskel_dkk').order('dato').then(x => x.error ? [] : (x.data || []), () => [])
  ]);
  D = byg(b, rl.data, bu, a, g, ref, tr, nbl, er, rl.live, vbp);
  D.bsk = (bsk || []).map(x => ({ k: x.kode, d: x.dato, s: +x.bank_saldo, n: +x.kandidater || 1 }));
  D.bsp = (bsp || []).map(x => ({ k: x.konto_kode, d: x.dato, s: +x.saldo, fil: x.kilde_fil || '' }));
  D.bsp.forEach(x => { if(!D.bsk.some(y => y.k === x.k && y.d === x.d)) D.bsk.push({ k: x.k, d: x.d, s: x.s, n: 1 }); });
  D.fordOk = !!kfo; D.kortOk = !!kko;
  D.ford = (kfo || []).map(x => ({ i: x.linje_nr, d: x.dato, kat: x.kategori, r: x.ref_no || '', b: +x.beloeb_dkk || 0, m: x.metode || '', note: x.note || '', hr: !!x.har_rejse, af: x.afrejse || '', erst: /^Erstatning/i.test(x.metode || '') }));
  D.kort = (kko || []).map(x => ({ r: x.ref_no, d: x.payment_date, s: x.settled_at || '', b: +x.amount_dkk || 0 }));
  D.kkurs = (kku || []).map(x => ({ r: x.ref_no, d: x.dato, linje: x.banklinje || '', kunde: +x.amount_dkk || 0, bank: +x.banking_deposit_dkk || 0, b: +x.kursforskel_dkk || 0 }));
  D.forud = (fb || []).map(x => ({ a: x.art, d: x.dato, r: x.ref_no, af: x.afrejse, b: +x.beloeb_dkk || 0 }));
  D.ebal = (ref || []).filter(x => x.noegle === 'econ_balance').map(x => x.payload)[0] || null;
  D.kortgebyr = (kg || []).map(x => ({ d: x.settled_at || x.payment_date, ref: x.ref_no, b: +x.merchant_fee_dkk || 0, psp: x.psp || '' })).filter(x => x.d && String(x.d).slice(0, 4) === String(AAR));
}

/* ═══ GEM ═══ */
const FELT = { kat: 'kategori', gl: 'gl_konto', p: 'person' };
async function gemLinje(l, bf, ny){
  const felt = FELT[bf]; if(!felt || !l.id) return 'ukendt felt';
  const r = await db.from('vk_bank_aar').update({ [felt]: ny, rettet_at: new Date().toISOString(), rettet_af: hvem() }).eq('id', l.id).select('id');
  if(r.error || !r.data || !r.data.length) return (r.error && r.error.message) || 'ingen adgang';
  return '';
}
async function gemAfk(x){
  const lukket = x.status === 'lukket';
  const r = await db.from('vk_resultat_afklaring').update({ status: x.status, svar: x.svar || null, lukket_at: lukket ? new Date().toISOString() : null, lukket_af: lukket ? hvem() : null }).eq('id', x.id).select('id');
  if(r.error || !r.data || !r.data.length) return (r.error && r.error.message) || 'ingen adgang';
  return '';
}

/* R1111: flueben «afstemt i Dolphin» pr. banklinje × rejse */
async function gemDolphin(x, ja){
  const nu = new Date().toISOString();
  const r = await db.from('dolphin_registrering').upsert({ linje_nr: x.linje_nr, ref_no: x.ref_no || '', registreret: ja, registreret_af: ja ? hvem() : null, registreret_at: ja ? nu : null, updated_at: nu }, { onConflict: 'linje_nr,ref_no' }).select('id');
  if(r.error || !r.data || !r.data.length) return (r.error && r.error.message) || 'ingen adgang';
  return '';
}

/* ═══ SELVE SIDEN (prototypen) — kører inde i den indre skygge-rod ═══ */
function start(INDRE, D0, API){

var D = D0, T0 = API.idag, AAR = 2026;
var MON = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec'];
var MDR = ['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december']; /* R1089: hele månedsnavne i forklaringer */
var S = API.S || { p: 'overblik', aar: 2026, vis: 'aar', aaben: '', lev: '30', levVal: 'alle', bq: '', bkat: 'alle', bacc: 'alle', bmon: 'alle', busik: false, bkonto: '', blim: 80,
  rq: '', rmon: 'alle', rsort: 'afrejse', rdir: 1, rbr: 'alle', afk: 'aaben', vpst: {} };
var KAT = { kunde:'Kunde', leverandoer:'Leverandør', drift:'Drift', loen:'Løn', intern:'Intern overførsel', udbytte:'Udbytte', laan:'Lån', refusion:'Refusion til kunde', skat:'Skat', mellemregning:'Mellemregning', afklar:'Afklares' };
var PERS = { WP:'Wendie', RK:'Rasmus', EP:'Emilie', MP:'MP' };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function nf(n){ return Math.round(+n || 0).toLocaleString('da-DK'); }
function nf2(n){ return (+n || 0).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function mio(n){ return (n / 1e6).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' mio.'; }
function tk(n){ return Math.round((+n || 0) / 1000).toLocaleString('da-DK'); }
function kort(n){ var a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toLocaleString('da-DK', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' mio' : a >= 1000 ? tk(n) + ' t' : nf(n); }
function pct(a, b){ return b ? (a / b * 100).toLocaleString('da-DK', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' %' : '—'; }
function fd(s){ return s ? (+s.slice(8,10)) + '. ' + MON[+s.slice(5,7)-1].toLowerCase() + (s.slice(0,4) != AAR ? ' ' + s.slice(2,4) : '') : ''; }
function sum(a, f){ return a.reduce(function(s, x){ return s + (+(f ? f(x) : x) || 0); }, 0); }
function rng(a, fra, til){ var s = 0; for(var i = fra; i < til; i++) s += a[i] || 0; return s; }
function nul(){ return [0,0,0,0,0,0,0,0,0,0,0,0]; }
function dage(a, b){ return Math.round((new Date(a) - new Date(b)) / 864e5); }
function $(id){ return INDRE.getElementById(id); }
function toast(t){ var e = $('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(function(){ e.style.opacity = 0; }, 3600); }
function knavn(k){ k = String(k || '').replace('?',''); return (D.kontonavn && D.kontonavn[k]) || ''; }
function glNavn(k){ return knavn(k); }

/* ── e-conomics kontoplan: sektionerne som i saldobalancen ── */
var SEK = [
  { id:'oms',  navn:'Omsætning', sumnavn:'Omsætning i alt', fra:1000, til:1299, indt:1, farve:'#6C4FE0' },
  { id:'dir',  navn:'Direkte omkostninger', sumnavn:'Direkte omkostninger i alt', fra:1300, til:1999, farve:'#1B9AAA' },
  { id:'lon',  navn:'Lønninger', sumnavn:'Lønninger i alt', fra:2200, til:2299, farve:'#C77D0A' },
  { id:'salg', navn:'Salgs- og rejseomkostninger', sumnavn:'Salgs- og rejseomkostninger i alt', fra:2700, til:2899, farve:'#D6457A' },
  { id:'lok',  navn:'Lokaleomkostninger', sumnavn:'Lokaleomkostninger i alt', fra:3400, til:3499, farve:'#3F7DD8' },
  { id:'adm',  navn:'Administrationsomkostninger', sumnavn:'Administrationsomkostninger i alt', fra:3600, til:3799, farve:'#7A6A9E' },
  { id:'fin',  navn:'Renter og valutakurs', sumnavn:'Renter og valutakurs i alt', fra:4300, til:4499, indt:1, farve:'#12805c' }
];
/* hvilken konto i resultatopgørelsen en banklinje tæller på (null = ikke i resultatet) */
/* ═══ KURS: gevinst/tab på valutakontiene — R1063. Kontoudtogets valutabeløb × Nationalbankens kurs.
   gevinst = ultimosaldo × kurs på slutdagen − primosaldo × kurs 31.12 − Σ (hver bevægelse × kursen den dag) ═══ */
var VKONTI = [['DB-NOK','NOK','Danske Bank NOK'],['DB-USD','USD','Danske Bank USD'],['REV-NOK','NOK','Revolut NOK'],['REV-USD','USD','Revolut USD'],['REV-EUR','EUR','Revolut EUR'],['REV-GBP','GBP','Revolut GBP']];
var NBK = {};
function nbKurs(v, d){ if(v === 'DKK') return 1; var K = D.nb && D.nb[v]; if(!K) return null; var ks = NBK[v] || (NBK[v] = Object.keys(K).sort()), lo = 0, hi = ks.length - 1, r = null;
  while(lo <= hi){ var m = (lo + hi) >> 1; if(ks[m] <= d){ r = ks[m]; lo = m + 1; } else hi = m - 1; } return r ? K[r] : null; }
function nbSidste(){ var ks = NBK.NOK || (D.nb && D.nb.NOK ? (NBK.NOK = Object.keys(D.nb.NOK).sort()) : []); return ks.length ? ks[ks.length - 1] : ''; }
var KOPG = {};
function kursOpg(slut){
  slut = slut || nbSidste(); if(KOPG[slut]) return KOPG[slut];
  var tot = 0, r = VKONTI.map(function(a){ var p = +(D.primo[a[0]] || 0), bev = 0, bd = 0, n = 0, k0 = nbKurs(a[1], '2025-12-31'), k1 = nbKurs(a[1], slut);
    D.bank.forEach(function(l){ if(l.k !== a[0] || l.d > slut) return; bev += l.b; bd += l.b * nbKurs(a[1], l.d); n++; });
    var ult = p + bev, g = ult * k1 - p * k0 - bd; tot += g;
    return { k: a[0], v: a[1], navn: a[2], primo: p, bev: bev, ult: ult, k0: k0, k1: k1, n: n, g: g }; });
  return (KOPG[slut] = { slut: slut, r: r, tot: tot });
}
function harKurs(){ return !!(D.nb && D.nb.NOK && D.primo && D.primo['DB-NOK'] != null); }
/* ═══ POSTER UDEN REJSE — R1137 (Wendie 25.12.2026). Dele af leverandørbetalinger, der ikke ligger på en kunderejse: firmaets egne
   studierejser (→ 2770 Rejseudgifter), betalinger sendt og returneret med kurs-/gebyrforskel, dobbeltbetalinger og kickback.
   Erstatninger tælles for sig (R1089). Dele på kundelinjer hører ikke hjemme i fordelingen og tælles ikke — kontrolsiden viser dem. ═══ */
function udenRejse(){ return (D.ford || []).filter(function(x){ return !x.hr && !x.erst && x.kat !== 'kunde'; }).map(function(x){ return { i: x.i, d: x.d, r: x.r, b: x.b, m: x.m, note: x.note, studie: /^STUDIEREJSE/i.test(x.r) }; }); }
/* Kunder, der har fået alt retur i egen valuta: kronerne ind og ud er ikke ens, og forskellen er et kurstab (eller en gevinst) */
function refKurs(til){ var net = {}; (D.forud || []).forEach(function(x){ if(x.a === 'kunde') net[x.r] = (net[x.r] || 0) + x.b; });
  return D.rejser.filter(function(r){ return r.afrejse <= til && /^Alt refunderet/i.test(r.omsaetning_kilde || '') && Math.abs(net[r.ref_no] || 0) >= 0.5; }).map(function(r){ return { r: r.ref_no, navn: r.navn, b: -(net[r.ref_no] || 0) }; }); }
var OVR = {};
function ovrigt(til){ if(OVR[til]) return OVR[til];
  var u = udenRejse().filter(function(x){ return !x.studie && x.d <= til; }), k = refKurs(til);
  /* R1138 (Wendie 26.12.2026): kursforskel på kundebetalinger — rejsen er i kroner, kunden betalte i anden valuta. Kunden er
     krediteret rejsens kronebeløb; banken fik valutaen, som i kroner til Nationalbankens kurs på dagen er lidt mere eller mindre. */
  var kk = (D.kkurs || []).filter(function(x){ return x.d <= til; });
  return (OVR[til] = { v: -(sum(u, function(x){ return x.b; }) + sum(k, function(x){ return x.b; })) + sum(kk, function(x){ return x.b; }), uden: u, kurs: k, kkurs: kk }); }
/* ═══ VEKSLING — R1136 (Wendie 25.12.2026): veksling og overførsel mellem egne konti. Linjerne står i kroner til Nationalbankens
   kurs på dagen, så summen af de interne overførsler (kategori «intern») er det, de har kostet: bankens kurs ved veksling,
   overførselsgebyrer og kursændringen, mens pengene var undervejs mellem to konti (kursgevinsten ser kun det, der står på en konto).
   Negativt tal = tab. Er en overførsel undervejs ved skæringsdatoen (kun det ene ben er bogført i de sidste seks dage), holdes
   de dage ude, til det andet ben er kommet — ellers ville et helt ben tælle som tab eller gevinst. ═══ */
var VEKS = {};
function veksling(til){
  til = til || D.bank.reduce(function(d, l){ return l.d > d ? l.d : d; }, ''); if(VEKS[til]) return VEKS[til];
  var x = new Date(Date.UTC(+til.slice(0,4), +til.slice(5,7) - 1, +til.slice(8,10) - 6)), fra = x.toISOString().slice(0,10);
  var L = D.bank.filter(function(l){ return l.kat === 'intern' && l.d <= til; }), ny = L.filter(function(l){ return l.d >= fra; });
  var net = sum(ny, function(l){ return l.dkk; }), vol = sum(ny, function(l){ return Math.abs(l.dkk); }) / 2;
  var undervejs = vol > 0 && Math.abs(net) > 5000 && Math.abs(net) > 0.02 * vol;
  return (VEKS[til] = { v: sum(undervejs ? L.filter(function(l){ return l.d < fra; }) : L, function(l){ return l.dkk; }), undervejs: undervejs, n: L.length });
}
/* ═══ FORKLARING pr. banklinje: hvorfor linjen er bogført, som den er ═══ */
function forklar(l){
  var g = kontoAf(l), t, rj = l.r ? ' ' + l.r.join(', ') : '';
  if(l.kat === 'intern') t = 'Overførsel mellem egne konti eller veksling — tæller ikke i resultatet';
  else if(l.kat === 'kunde') t = (l.b < 0 ? 'Tilbagebetaling til kunde' : 'Indbetaling fra kunde') + rj + ' — omsætningen tælles i rejsens afrejsemåned, ikke på betalingsdagen';
  else if(l.kat === 'leverandoer') t = (l.b > 0 ? 'Penge retur fra leverandør' : 'Betaling til leverandør') + rj + ' — omkostningen tælles i rejsens afrejsemåned';
  else if(l.kat === 'refusion') t = 'Refusion til kunde' + rj + ' — trækkes fra på rejsen';
  else if(l.kat === 'loen') t = 'Løn — konto ' + g + ' ' + knavn(g) + ', tælles i betalingsmåneden';
  else if(l.kat === 'drift') t = g ? 'Driftsudgift — konto ' + g + ' ' + knavn(g) + ', tælles i betalingsmåneden med det beløb, banken har trukket' : 'Balancepost (konto ' + (l.gl || 'mangler') + ') — tæller ikke i resultatet';
  else if(l.kat === 'udbytte') t = 'Udbytte til ejer — tæller ikke i resultatet';
  else if(l.kat === 'laan') t = 'Lån/afdrag — tæller ikke i resultatet';
  else if(l.kat === 'skat') t = 'Skat/moms — balancepost, tæller ikke i resultatet';
  else if(l.kat === 'mellemregning') t = 'Mellemregning med ejer — tæller ikke i resultatet';
  else t = 'Ikke afklaret endnu';
  if(l.v !== 'DKK'){ var k = nbKurs(l.v, l.d); t += ' · ' + l.v + ' omregnet ' + (l.s ? 'med fast kurs (skøn)' : l.ks === 'Q3-kassekladde' ? 'som i kassekladden' : 'til DKK') + (k ? '; Nationalbanken ' + fd(l.d) + ': ' + (k * 100).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''); }
  if(/\?/.test(l.gl || '')) t += ' · kontoen er et gæt';
  if(l.p) t += ' · ' + (PERS[l.p] || l.p);
  if(l.ret) t += ' · rettet i hånden';
  return t;
}
function kontoAf(l){
  var g = String(l.gl || '').replace('?','').trim();
  if(l.kat === 'loen'){ if(g === '6921') return '2223'; if(g.indexOf('2222') === 0) return '2222'; if(/^\d{4}$/.test(g) && +g < 5000) return g; return '2210'; }
  if(l.kat !== 'drift') return null;
  if(!/^\d{4}$/.test(g) || +g >= 5000 || g === '4900') return null;
  return g;
}
/* Model for ét år. Hver række har tre lag pr. måned: F = realiseret (faktisk), B = booket, K = skøn. */
var KVG = 2625; /* bankens kvartalsgebyrer i december ud over et almindeligt månedsgebyr (Resultat 2026, Wendie 06.12.2026) */
/* R1090: sidste dag i måned i (0-baseret) som ISO-dato */
function mdSlut(i){ var d = new Date(AAR, i + 1, 0).getDate(); return AAR + '-' + String(i + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
/* R1089: forsikringserstatning (andre driftsindtægter) — tælles på bankdatoen, til og med «til» (ISO-dato) */
function erstatning(til){ var dato = {}; D.bank.forEach(function(l){ dato[l.i] = l.d; });
  return sum(D.erst || [], function(x){ var d = dato[x.i]; return (!til || (d && d <= til)) ? x.b : 0; }); }
var MODEL = {};
function model(Y){
  if(MODEL[Y]) return MODEL[Y];
  var sidste = D.bank.reduce(function(d, l){ return l.d > d ? l.d : d; }, ''), LM = +sidste.slice(5,7) - 1;
  var R = {}, usik = {};
  function rk(k){ return R[k] || (R[k] = { F: nul(), B: nul(), K: nul(), Bu: nul() }); }
  var dir = rk('dir'), antal = { afrejst: 0, booket: 0 }, skoenIDir = 0;
  if(Y === 2026){
    D.rejser.forEach(function(r){ var i = +r.afrejse.slice(5,7) - 1, k = (r.br === 'MN' || r.br === 'NO') ? '1020' : '1010', af = r.afrejse <= sidste;
      rk(k)[af ? 'F' : 'B'][i] += +r.omsaetning_dkk; dir[af ? 'F' : 'B'][i] += +r.omkostning_dkk; antal[af ? 'afrejst' : 'booket']++;
      if(af) skoenIDir += (+r.udestaaende_dkk) + (+r.ikke_fundet_dkk); });
    D.bank.forEach(function(l){ var k = kontoAf(l); if(!k) return; rk(k).F[+l.d.slice(5,7) - 1] -= l.dkk + (l.mv || 0); /* R1091: uden fradragsberettiget moms */ if(/\?/.test(l.gl || '')) usik[k] = true; });
    (D.kortgebyr || []).forEach(function(x){ if(x.d <= sidste) rk('3628').F[+x.d.slice(5,7) - 1] += x.b; }); /* R1092: kortgebyr på kundebetalinger, konto 3628 som i e-conomic */
    /* R1137: leverandørbetalinger for firmaets egne studierejser ligger i fordelingen uden kunderejse — de er rejseudgifter (2770) */
    udenRejse().forEach(function(x){ if(x.studie && x.d <= sidste) rk('2770').F[+x.d.slice(5,7) - 1] += x.b; });
    Object.keys(D.budget.konti).forEach(function(k){ rk(k).Bu = D.budget.konti[k].slice(); });
    /* R1089 (Wendie 06.12.2026): resten af året skønnes som seneste hele måned — i den løbende måned kun det, der mangler —
       plus bankens kvartalsgebyrer i december (KVG, som i december 2025). Før: «resten af budgettet». */
    Object.keys(R).forEach(function(k){ if(!/^\d{4}$/.test(k) || +k < 2000) return; var r = R[k], sm = LM > 0 ? r.F[LM - 1] : 0;
      for(var i = LM; i < 12; i++) r.K[i] = i === LM ? Math.max(0, sm - r.F[i]) : sm; });
    if(LM >= 0) rk('3628').K[11] += KVG;
    rk('oms_bud').Bu = D.budget.oms.slice(); dir.Bu = D.budget.oms.map(function(o, i){ return o - D.budget.db[i]; });
  } else {
    var M0 = model(2026), dg = M0.sum('db', 'F', 0, 12) / M0.sum('oms', 'F', 0, 12);
    D.solgt.forEach(function(r){ if(+r.afrejse.slice(0,4) !== Y) return; var i = +r.afrejse.slice(5,7) - 1; rk(r.br === 'MN' || r.br === 'NO' ? '1020' : '1010').B[i] += r.dkk; dir.B[i] += r.dkk * (1 - dg); antal.booket++; });
    if(Y === 2027){ /* skøn = 2026-niveau, indtil der er lagt et budget */
      for(var i = 0; i < 12; i++){ ['1010','1020'].forEach(function(k){ var f = M0.R[k] ? M0.R[k].F[i] + M0.R[k].B[i] : 0, r = rk(k); r.K[i] = Math.max(0, f - r.B[i]); });
        var o = rk('1010').K[i] + rk('1020').K[i]; dir.K[i] = o * (1 - dg); }
      Object.keys(M0.R).forEach(function(k){ if(!/^\d{4}$/.test(k) || +k < 2000) return; var a = M0.R[k], r = rk(k); for(var i = 0; i < 12; i++) r.K[i] = a.F[i] + a.K[i]; });
    }
  }
  function konti(s){ var set = {}; Object.keys(D.econ).concat(Object.keys(D.budget.konti), Object.keys(R)).forEach(function(k){ if(/^\d{4}$/.test(k) && +k >= s.fra && +k <= s.til) set[k] = 1; }); return Object.keys(set).sort(); }
  function v(id, lag, i){ /* sektion eller konto, ét lag, én måned */
    if(id === 'oms') return (R['1010'] ? R['1010'][lag][i] : 0) + (R['1020'] ? R['1020'][lag][i] : 0) + (lag === 'Bu' && R.oms_bud ? R.oms_bud.Bu[i] : 0);
    if(id === 'dir') return dir[lag][i];
    if(id === 'fin') return 0;
    if(id === 'db') return v('oms', lag, i) - v('dir', lag, i);
    if(id === 'kap') return v('lon', lag, i) + v('salg', lag, i) + v('lok', lag, i) + v('adm', lag, i);
    if(id === 'res') return v('db', lag, i) - v('kap', lag, i);
    var s = SEK.filter(function(x){ return x.id === id; })[0];
    if(s) return sum(konti(s), function(k){ return R[k] ? R[k][lag][i] : 0; });
    return R[id] ? R[id][lag][i] : 0;
  }
  function su(id, lag, fra, til){ var t = 0; for(var i = fra; i < til; i++) t += lag === 'A' ? v(id,'F',i) + v(id,'B',i) + v(id,'K',i) : v(id, lag, i); return t; }
  var kurs = {}; D.bud.forEach(function(b){ if(b.gruppe === 'Kurs') kurs[b.maaned] = +b.beloeb_dkk; });
  if(harKurs()){ kurs[6] = kursOpg('2026-06-30').tot; kurs[9] = kursOpg('2026-09-30').tot; kurs[11] = kursOpg().tot; }
  var veks = {}, ovr = {}; if(Y === 2026){ veks[6] = veksling('2026-06-30').v; veks[9] = veksling('2026-09-30').v; veks[11] = veksling(sidste).v;
    ovr[6] = ovrigt('2026-06-30').v; ovr[9] = ovrigt('2026-09-30').v; ovr[11] = ovrigt(sidste).v; }
  return (MODEL[Y] = { Y: Y, R: R, LM: Y === 2026 ? LM : -1, sidste: sidste, konti: konti, v: v, sum: su, usik: usik, antal: antal, skoenIDir: skoenIDir, kurs: kurs, kursNu: Y === 2026 ? (kurs[11] || 0) : 0, veks: veks, veksNu: Y === 2026 ? (veks[11] || 0) : 0, ovr: ovr, ovrNu: Y === 2026 ? (ovr[11] || 0) : 0 });
}
/* e-conomic (saldobalance 01.01–30.09.26): naturligt fortegn — indtægt +, omkostning + */
function econ(id){
  var s = SEK.filter(function(x){ return x.id === id; })[0];
  function a(k){ var e = D.econ[k]; if(!e) return null; var q = SEK.filter(function(x){ return +k >= x.fra && +k <= x.til; })[0]; return q && q.indt ? -e.ytd : e.ytd; }
  if(s) return sum(Object.keys(D.econ).filter(function(k){ return +k >= s.fra && +k <= s.til; }), a);
  if(id === 'db') return econ('oms') - econ('dir');
  if(id === 'kap') return econ('lon') + econ('salg') + econ('lok') + econ('adm');
  if(id === 'res') return econ('db') - econ('kap');
  if(id === 'resskat') return econ('res') + econ('fin');
  return a(id);
}
/* R1090 (Wendie 07.12.2026: «den intern balance ser heller ikke ud til at være up to date»): fra personfordelingen i
   vk_bank_person (egen, fælles delt 50/50, team). Udbyttet står for sig. «mangler» = rejseudgifter uden fordeling. */
var PNAVN = { WEN: 'Wendie', RAS: 'Rasmus', EMI: 'Emilie', TEAM: 'Team' };
function intern(){
  var bl = {}, har = {}; D.bank.forEach(function(l){ bl[l.i] = l; });
  var o = {}, sidste = ''; ['WEN','RAS','EMI','TEAM'].forEach(function(k){ o[k] = { sum: 0, n: 0, linjer: [] }; });
  (D.vbp || []).forEach(function(x){ var p = o[x.person] || (o[x.person] = { sum: 0, n: 0, linjer: [] }), l = bl[x.i] || {}; har[x.i] = 1;
    p.sum += x.b; p.n++; p.linjer.push({ d: l.d || '', t: l.t || '', b: x.b, art: x.art, gruppe: x.gruppe, tur: x.tur, andel: x.andel });
    if(l.d && l.d > sidste) sidste = l.d; });
  var udb = { WEN: 0, RAS: 0 }; D.bank.forEach(function(l){ if(l.kat !== 'udbytte') return; if(/ RK /.test(l.t)) udb.RAS -= l.dkk; else if(/ WP /.test(l.t)) udb.WEN -= l.dkk; });
  var mangler = D.bank.filter(function(l){ var g = String(l.gl || ''); return !har[l.i] && l.p !== 'DRIFT' && l.dkk < 0 && ((l.kat === 'drift' && /^(2770|2750|2241)/.test(g)) || (l.kat === 'leverandoer' && /^2770/.test(g)) || (l.kat === 'drift' && !!l.uk)); });
  return { P: o, udb: udb, sidste: sidste, diff: o.RAS.sum - o.WEN.sum, mangler: mangler };
}
function saer(x){ return +x.omkostning_dkk < 0 || +x.db_dkk < 0 || (+x.omsaetning_dkk > 0 && +x.db_dkk / +x.omsaetning_dkk > 0.5); }
function kraeverBilag(l){ return l.kat !== 'intern' && l.b < 0 && !/kortbetaling, 1\.50%|gebyr|fee/i.test(l.t); }
function manglerBilag(){ return D.bank.filter(function(l){ return kraeverBilag(l) && !l.bl; }); }
function usikre(){ return D.bank.filter(function(l){ return /\?/.test(l.gl || '') || l.kat === 'afklar'; }); }
function vpStatus(v, i){ return S.vpst[i] || 'aaben'; }
function vpAabne(){ return D.vp.map(function(v, i){ v.i = i; return v; }).filter(function(v){ return v.belob > 0 && vpStatus(v, v.i) === 'aaben'; }); }

/* ── diagrammer: tal står altid på søjlerne ── */
function tipBind(id, n, html){
  setTimeout(function(){ var c = $(id); if(!c) return; var tip = c.querySelector('.tip');
    c.querySelectorAll('.hit').forEach(function(r){
      r.addEventListener('mousemove', function(){ var bb = c.getBoundingClientRect(), rb = r.getBoundingClientRect(), x = rb.left - bb.left + rb.width / 2;
        tip.innerHTML = html(+r.dataset.i); tip.style.top = '0px'; tip.style.opacity = 1;
        var w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(bb.width - w, x - w / 2)) + 'px'; });
      r.addEventListener('mouseleave', function(){ tip.style.opacity = 0; }); }); }, 0);
}
function akse(min, max, y, W, pl, dark){
  var span = max - min || 1, trin = Math.pow(10, Math.floor(Math.log10(span / 3))), k = span / trin; trin *= k > 12 ? 5 : k > 6 ? 2 : 1;
  var s = ''; for(var t = Math.ceil(min / trin) * trin; t <= max + 1e-6; t += trin){
    s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="' + (dark ? 'rgba(255,255,255,' + (Math.abs(t) < 1e-6 ? '.34' : '.1') + ')' : (Math.abs(t) < 1e-6 ? '#b9b3d1' : '#eceaf4')) + '" stroke-width="1"/>'
      + '<text x="' + (pl - 6) + '" y="' + (y(t) + 3.5).toFixed(1) + '" text-anchor="end">' + kort(t) + '</text>'; }
  return s;
}
/* søjler: mode 'stak' (lag oven på hinanden) eller 'gruppe' (side om side). Tal over hver søjle. */
function bars(o){
  var W = 760, H = o.h || 250, pl = 46, pb = o.diff ? 54 : 24, pt = o.baand ? 30 : 20, n = o.labels.length, bw = (W - pl) / n, id = 'c' + Math.random().toString(36).slice(2, 8), grp = o.mode === 'gruppe';
  var hi = 0, lo = 0;
  o.labels.forEach(function(_, i){ var p = 0, q = 0; o.series.forEach(function(s){ var v = s.values[i] || 0; if(grp){ hi = Math.max(hi, v); lo = Math.min(lo, v); } else if(v >= 0) p += v; else q += v; }); if(!grp){ hi = Math.max(hi, p); lo = Math.min(lo, q); } });
  hi = hi || 1; var pad = (hi - lo) * .1; hi += pad; if(lo < 0) lo -= pad;
  var sc = (H - pb - pt) / (hi - lo), y = function(v){ return pt + (hi - v) * sc; }, svg = akse(lo, hi, y, W, pl, o.dark), ns = o.series.length;
  if(o.baand) o.labels.forEach(function(_, i){ svg += '<rect x="' + (pl + i * bw + 3).toFixed(1) + '" y="4" width="' + (bw - 6).toFixed(1) + '" height="' + (H - 6) + '" rx="10" fill="' + (o.dark ? 'rgba(255,255,255,' + (o.nu === i ? '.13' : i % 2 ? '.025' : '.06') + ')' : (i % 2 ? '#fbfaff' : '#f4f1fc')) + '"/>'; });
  o.labels.forEach(function(lb, i){
    var x0 = pl + i * bw, up = 0, dn = 0, totP = 0, totN = 0;
    o.series.forEach(function(s, si){ var v = s.values[i] || 0; if(!v && !grp) return;
      var col = s.neg && v < 0 ? s.neg : s.color, w = grp ? bw * .78 / ns : bw * .62, x = grp ? x0 + bw * .11 + si * w : x0 + bw * .19, h = Math.max(1.5, Math.abs(v) * sc - (grp ? 0 : 2));
      var yy = grp ? (v >= 0 ? y(v) : y(0)) : (v >= 0 ? y(up + v) : y(-dn) + 2);
      svg += '<rect x="' + (x + (grp ? 1 : 0)).toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + (w - (grp ? 2 : 0)).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + Math.min(4, w / 3).toFixed(1) + '" fill="' + col + '"' + (s.fade && s.fade[i] ? ' opacity=".42"' : '') + (s.dash ? ' fill-opacity=".28" stroke="' + col + '" stroke-dasharray="3 2"' : '') + '/>';
      if(grp && o.tal !== false && (ns < 3 || bw > 80)) svg += '<text class="vl" x="' + (x + w / 2).toFixed(1) + '" y="' + (v >= 0 ? y(v) - 4 : y(v) + 12).toFixed(1) + '" text-anchor="middle">' + (o.fmt || tk)(v) + '</text>';
      if(v >= 0){ up += v; totP += v; } else { dn += -v; totN += v; } });
    if(!grp && o.tal !== false){ if(totP) svg += '<text class="vl" x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (y(totP) - 5).toFixed(1) + '" text-anchor="middle">' + (o.fmt || tk)(totP) + '</text>';
      if(totN) svg += '<text class="vl" x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (y(totN) + 13).toFixed(1) + '" text-anchor="middle">' + (o.fmt || tk)(totN) + '</text>'; }
    if(o.diff){ var df = (o.series[0].values[i] || 0) - (o.series[1].values[i] || 0); svg += '<text class="df" x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" style="fill:' + (df >= 0 ? (o.dark ? '#8ff0bd' : '#12805c') : (o.dark ? '#ffa2ab' : '#c9304a')) + '">' + (df >= 0 ? '+' : '−') + tk(Math.abs(df)) + '</text>'; }
    svg += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - (o.diff ? 30 : 6)) + '" text-anchor="middle"' + (o.nu === i ? ' style="font-weight:700;fill:' + (o.dark ? '#fff' : '#14121f') + '"' : '') + '>' + esc(lb) + '</text>'
      + '<rect class="hit" data-i="' + i + '" x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent"' + (o.klik ? ' style="cursor:pointer"' : '') + '/>'; });
  tipBind(id, n, function(i){ return '<b>' + esc(o.labels[i]) + (o.under && o.under[i] ? ' · ' + o.under[i] : '') + '</b><br>' + o.series.map(function(s){ return '<i style="background:' + (s.neg && s.values[i] < 0 ? s.neg : s.color) + '"></i>' + esc(s.name) + ' <b>' + nf(s.values[i]) + '</b>'; }).join('<br>') + (!grp && ns > 1 ? '<br>I alt <b>' + nf(sum(o.series, function(s){ return s.values[i]; })) + '</b>' : ''); });
  if(o.klik) setTimeout(function(){ var c = $(id); if(c) c.querySelectorAll('.hit').forEach(function(r){ r.addEventListener('click', function(){ o.klik(+r.dataset.i); }); }); }, 0);
  return '<div class="chart' + (o.dark ? ' dk' : '') + '" id="' + id + '"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '">' + svg + '</svg><div class="tip"></div></div>'
    + (o.stille ? '' : (ns > 1 || o.legende ? '<div class="lg" style="margin-top:10px">' + o.series.map(function(s){ return '<span><i style="background:' + s.color + (s.dash ? ';opacity:.4' : '') + '"></i>' + esc(s.name) + ' <b>' + kort(sum(s.values)) + '</b></span>'; }).join('') + '</div>' : '')
    + (o.tal !== false ? '<div class="note" style="margin-top:6px">Tal i tusinde kr.</div>' : ''));
}
/* linjer: akkumuleret, med tal i enden af hver linje */
function linjer(o){
  var W = 760, H = o.h || 300, pl = 54, pr = 132, pb = 28, pt = 26, n = o.labels.length, id = 'c' + Math.random().toString(36).slice(2, 8);
  var alle = []; o.series.forEach(function(s){ s.values.forEach(function(v){ if(v != null) alle.push(v); }); });
  var hi = Math.max.apply(null, alle.concat([0])), lo = Math.min.apply(null, alle.concat([0])), pad = (hi - lo) * .12; hi += pad; if(lo < 0) lo -= pad;
  var y = function(v){ return pt + (hi - v) / (hi - lo) * (H - pb - pt); }, x = function(i){ return pl + i * (W - pl - pr) / (n - 1); }, svg = akse(lo, hi, y, W - pr, pl, o.dark), ender = [];
  svg += '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + o.series[0].color + '" stop-opacity=".38"/><stop offset="1" stop-color="' + o.series[0].color + '" stop-opacity="0"/></linearGradient></defs>';
  /* budget og andre linjer først, hovedlinjen øverst */
  o.series.slice().reverse().forEach(function(s){ var si = o.series.indexOf(s), pts = []; s.values.forEach(function(v, i){ if(v != null) pts.push([x(i), y(v), v, i]); }); if(!pts.length) return;
    var d = pts.map(function(p, j){ return (j ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('');
    if(si === 0) svg += '<path d="' + d + 'L' + pts[pts.length-1][0].toFixed(1) + ',' + y(0).toFixed(1) + 'L' + pts[0][0].toFixed(1) + ',' + y(0).toFixed(1) + 'Z" fill="url(#' + id + 'g)"/>';
    svg += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (si ? 2 : 3.2) + '" stroke-linecap="round" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="2 6"' : '') + (si ? ' opacity=".9"' : '') + '/>';
    if(si === 0) pts.forEach(function(p, j){ var sidst = j === pts.length - 1;
      svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (sidst ? 6 : 3.5) + '" fill="' + s.color + '" stroke="' + (o.dark ? '#1d1650' : '#fff') + '" stroke-width="2"/>';
      if(!sidst) svg += '<text class="vl" x="' + p[0].toFixed(1) + '" y="' + (p[1] - 11).toFixed(1) + '" text-anchor="middle">' + tk(p[2]) + '</text>'; });
    var e = pts[pts.length - 1]; if(si) svg += '<circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="5" fill="' + s.color + '" stroke="' + (o.dark ? '#1d1650' : '#fff') + '" stroke-width="2"/>';
    ender.push({ y: e[1], x: e[0], s: s, v: e[2] }); });
  /* endemærker i højre margin: navn + tal, skubbet fra hinanden så de aldrig ligger oven i hinanden */
  ender.sort(function(a, b){ return a.y - b.y; }); for(var q = 1; q < ender.length; q++) if(ender[q].y - ender[q-1].y < 40) ender[q].y = ender[q-1].y + 40;
  ender.forEach(function(e){ var lx = W - pr + 14;
    svg += '<line x1="' + (e.x + 7).toFixed(1) + '" y1="' + y(e.v).toFixed(1) + '" x2="' + (lx - 4) + '" y2="' + (e.y - 4).toFixed(1) + '" stroke="' + e.s.color + '" stroke-width="1" opacity=".55"/>'
      + '<text class="el" x="' + lx + '" y="' + (e.y - 1).toFixed(1) + '" style="fill:' + e.s.color + '">' + kort(e.v) + '</text><text x="' + lx + '" y="' + (e.y + 14).toFixed(1) + '">' + esc(e.s.slut || e.s.name) + '</text>'; });
  o.labels.forEach(function(lb, i){ svg += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle"' + (o.nu === i ? ' style="fill:#fff;font-weight:700"' : '') + '>' + esc(lb) + '</text>'
    + '<rect class="hit" data-i="' + i + '" x="' + (x(i) - (W - pl - pr) / (n - 1) / 2).toFixed(1) + '" y="0" width="' + ((W - pl - pr) / (n - 1)).toFixed(1) + '" height="' + H + '" fill="transparent"/>'; });
  tipBind(id, n, function(i){ return '<b>' + esc(o.labels[i]) + '</b><br>' + o.series.map(function(s){ return s.values[i] == null ? '' : '<i style="background:' + s.color + '"></i>' + esc(s.name) + ' <b>' + nf(s.values[i]) + '</b><br>'; }).join(''); });
  return '<div class="chart' + (o.dark ? ' dk' : '') + '" id="' + id + '"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '">' + svg + '</svg><div class="tip"></div></div>';
}
function hbar(v, max, col){ return '<div style="height:8px;border-radius:4px;background:#f0edf8;overflow:hidden"><div style="height:100%;width:' + Math.max(1, Math.abs(v) / max * 100).toFixed(1) + '%;background:' + (col || 'var(--vio)') + ';border-radius:4px"></div></div>'; }
function td(v, c){ return '<td class="' + (c || '') + (v < -0.5 ? ' neg' : '') + '">' + nf(v) + '</td>'; }
function hero(eb, h, p){ return '<div class="hero"><div class="eyebrow">' + eb + '</div><h1>' + h + '</h1>' + (p ? (p.indexOf('<div') === 0 ? p : '<p>' + p + '</p>') : '') + '</div>'; }
/* regnestykke under overskriften: [tekst, tal, 'st' = sumlinje | 'lt' = lille] */
function calc(r){ return '<div class="calc">' + r.map(function(x){ return '<span class="' + (x[2] || '') + '">' + x[0] + '</span><span class="' + (x[2] === 'st' ? 'st' : '') + '">' + x[1] + '</span>'; }).join('') + '</div>'; }
function kpi(l, v, u, c){ return '<div class="card kpi"><div class="l">' + l + '</div><div class="v' + (c ? ' ' + c : '') + '">' + v + '</div><div class="u">' + u + '</div></div>'; }
function gk(l, v, u, chip){ return '<div class="glass"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="u">' + u + (chip ? ' ' + chip : '') + '</div></div>'; }
/* afvigelse mod budget: godt = grøn. For omkostninger er lavere end budget godt. */
function afv(f, b, indt, dark){ if(!b && !f) return ''; var d = f - b, godt = indt ? d >= 0 : d <= 0, t = (d >= 0 ? '+' : '−') + kort(Math.abs(d)).replace('-', '') + (b ? ' · ' + (d >= 0 ? '+' : '−') + Math.abs(d / b * 100).toFixed(0) + ' %' : '');
  return dark ? '<span class="dchip ' + (Math.abs(d) < 1 ? 'n' : godt ? 'g' : 'r') + '">' + t + '</span>' : '<span class="pill ' + (Math.abs(d) < 1 ? '' : godt ? 'g' : 'r') + '">' + t + '</span>'; }
function opt(a, v, f){ return a.map(function(x){ return '<option value="' + esc(x) + '"' + (String(v) === String(x) ? ' selected' : '') + '>' + esc(f ? f(x) : x) + '</option>'; }).join(''); }
function monOpt(v){ return '<option value="alle">Alle måneder</option>' + MON.map(function(x, i){ return '<option value="' + (i+1) + '"' + (+v === i+1 ? ' selected' : '') + '>' + x + '</option>'; }).join(''); }
function aarListe(){ var a = {}; a[AAR] = 1; D.solgt.concat(D.vp).forEach(function(r){ a[+r.afrejse.slice(0,4)] = 1; }); return Object.keys(a).map(Number).sort(); }

/* ═══ SIDER ═══ */
var SIDER = [['overblik','Overblik'],['budget','Budget & resultat'],['saldo','Saldobalance'],['kontrol','Kontrol'],['moms','Moms & bogføring'],['revisor','Rapporter til revisor'],['leverandoer','Leverandørbetalinger'],['betingelser','Betalingsbetingelser'],['dolphin','Dolphin'],['bank','Bank & afstemning'],['kurs','Valutakurs'],['likviditet','Likviditet'],['ejere','Interne balancer'],['afklaring','Afklaring'],['mere','Flere sider']];
var IKON = { Dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  Enquiries:'<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>', 'Team Maldivia':'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.700 6 6"/><circle cx="17.500" cy="9" r="2.400"/><path d="M16.500 14.200c2.700.300 4.500 2.500 4.500 5.300"/>',
  Sales:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', Knowledge:'<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
  Finance:'<rect x="3" y="6" width="18" height="13" rx="2.500"/><path d="M3 10h18"/><path d="M7 15h4"/>', Tasks:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 12.500l2.500 2.500 4.500-5"/>',
  Marketing:'<path d="M4 10v4h3l6 4V6l-6 4z"/><path d="M17 9.500a4 4 0 0 1 0 5"/>', Reports:'<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7.500" y="11" width="3" height="6"/><rect x="13.500" y="7" width="3" height="10"/>' };
function taeller(p){
  if(p === 'leverandoer') return vpAabne().filter(function(v){ return v.forfald <= T0; }).length;
  if(p === 'bank') return usikre().length;
  if(p === 'kontrol'){ try { return kontrolData().roede; } catch(_){ return 0; } }
  if(p === 'afklaring') return D.afk.filter(function(a){ return a.status === 'aaben'; }).length + D.rejser.filter(saer).length;
  return 0;
}
function menu(){
  $('nav').innerHTML = Object.keys(IKON).map(function(p){ return '<a href="#" onclick="return false" class="' + (p === 'Finance' ? 'on' : '') + '" title="' + p + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IKON[p] + '</svg><span>' + p + '</span></a>'
    + (p === 'Finance' ? '<div class="sub">' + SIDER.map(function(s){ var n = taeller(s[0]); return '<button data-go="' + s[0] + '" class="' + (S.p === s[0] ? 'on' : '') + '">' + s[1] + (n ? '<span class="n">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>' : ''); }).join('');
  $('tabs').innerHTML = SIDER.map(function(s){ var n = taeller(s[0]); return '<button role="tab" data-go="' + s[0] + '" class="' + (S.p === s[0] ? 'on' : '') + '" aria-selected="' + (S.p === s[0]) + '">' + s[1] + (n ? '<span class="n' + (s[0] === 'leverandoer' ? ' r' : '') + '">' + n + '</span>' : '') + '</button>'; }).join('');
}

/* ── OVERBLIK: status for året til nu, kun faktiske tal ── */
function sOverblik(){
  var M = model(2026), L = M.LM, n1 = L + 1;
  var oms = M.sum('oms','F',0,n1), dir = M.sum('dir','F',0,n1), db = oms - dir, kap = M.sum('kap','F',0,n1), res = db - kap;
  var resF = M.sum('res','F',0,L), resB = M.sum('res','Bu',0,L), omsB = M.sum('oms','Bu',0,L), dbB = M.sum('db','Bu',0,L), kapB = M.sum('kap','Bu',0,L);
  var akF = [], akB = [], a = 0, b = 0; for(var i = 0; i < 12; i++){ b += M.v('res','Bu',i); akB.push(b); if(i <= L){ a += M.v('res','F',i); akF.push(a); } else akF.push(null); }
  var bO = M.sum('oms','B',0,12), bD = M.sum('dir','B',0,12);
  var mn = M.R['1020'] ? rng(M.R['1020'].F,0,12) : 0, md = M.R['1010'] ? rng(M.R['1010'].F,0,12) : 0;
  var aab = vpAabne(), forf = aab.filter(function(v){ return v.forfald <= T0; }), snart = aab.filter(function(v){ return v.forfald > T0 && dage(v.forfald, T0) <= 30; });
  var kred = D.vp.filter(function(v){ return v.belob < 0; }), us = usikre(), afk = D.afk.filter(function(q){ return q.status === 'aaben'; }), sr = D.rejser.filter(saer);
  var todo = [
    ['r','⏱','Leverandørbetalinger over forfald', forf.slice(0,3).map(function(v){ return v.vendor + ' ' + nf(v.belob) + ' ' + v.val; }).join(' · ') + (forf.length > 3 ? ' · +' + (forf.length - 3) : ''), forf.length + ' forfaldne', nf(sum(forf, function(v){ return v.dkk; })) + ' kr.', 'leverandoer', 'bad'],
    ['a','📅','Forfalder inden for 30 dage', snart.length + ' betalinger til ' + new Set(snart.map(function(v){ return v.vendor; })).size + ' leverandører', nf(sum(snart, function(v){ return v.dkk; })) + ' kr.', 'næste: ' + (snart.length ? fd(snart.map(function(v){ return v.forfald; }).sort()[0]) : '—'), 'leverandoer', 'warn'],
    ['g','↺','Kreditter, der skal trækkes fra', kred.map(function(v){ return v.vendor + ' ' + nf2(-v.belob) + ' ' + v.val; }).join(' · '), kred.length + ' kreditter', nf(-sum(kred, function(v){ return v.dkk; })) + ' kr.', 'leverandoer', 'good'],
    ['v','?','Banklinjer uden sikker konto', 'Står på 3617 med spørgsmålstegn, indtil du har sat kontoen', us.length + ' linjer', nf(-sum(us, function(l){ return l.dkk; })) + ' kr.', 'bank', ''],
    ['r','📎','Posteringer uden bilag', 'Udgående betalinger siden 1. juli, hvor der ikke ligger et bilag i Databanken (første, grove match)', manglerBilag().length + ' mangler', '', 'bank', 'bad'],
    ['v','✎','Åbne afklaringspunkter', 'Betalinger ikke fundet i bank, beløbsafvigelser, manglende refusioner og åbne usikkerheder', afk.length + ' åbne', '', 'afklaring', ''],
    ['a','!','Rejser med usædvanlige tal', sr.slice(0,4).map(function(r){ return r.ref_no; }).join(' · ') + ' m.fl.', sr.length + ' rejser', '', 'afklaring', 'warn']
  ];
  var maxR = Math.max.apply(null, MON.map(function(_, i){ return Math.abs(M.v('res','F',i)); }));
  /* R1089: overskriften er resultatet før afskrivninger og skat i dag — med erstatning og kursgevinst — og forventet 31.12 */
  var erNu = erstatning(M.sidste), erAar = erstatning(), kNu = M.kursNu, vNu = M.veksNu || 0, oNu = M.ovrNu || 0, tot = res + erNu + kNu + vNu + oNu;
  var resA = M.sum('res','A',0,12), totA = resA + erAar + kNu + vNu + oNu, budA = akB[11];
  var nbD = harKurs() ? fd(nbSidste()) : '';
  return '<div class="hero2"><div>' + hero('Året til nu · 1. jan – ' + fd(M.sidste) + ' · før afskrivninger og skat', mio(tot) + ' kr. i resultat.', calc([['Omsætning · ' + M.antal.afrejst + ' afrejste rejser', nf(oms)], ['− Direkte omkostninger', nf(dir)], ['= Dækningsbidrag · ' + pct(db, oms), nf(db), 'st'], ['− Løn og drift', nf(kap)], ['+ Forsikringserstatning', nf(erNu)], ['+ Kursgevinst valutakonti' + (nbD ? ' · kurs ' + nbD : ''), nf(kNu)], [(vNu <= 0 ? '− Tab' : '+ Gevinst') + ' ved veksling mellem egne konti', nf(Math.abs(vNu))], [(oNu <= 0 ? '− Kurstab' : '+ Kursgevinst') + ' og gebyr på kundebetalinger, retur og refusion', nf(Math.abs(oNu))], ['= Resultat før afskrivninger og skat', nf(tot), 'st'], ['Forventet 31.12 · ' + (M.antal.afrejst + M.antal.booket) + ' rejser, december som ' + MDR[Math.max(0, L - 1)], nf(totA), 'lt']])) + (D.rejserLive ? '' : '<p class="fk">Rejsetallene kunne ikke hentes i realtid og er fra øjebliksbilledet 18.11.</p>') + '</div>'
  + '<div class="glass hg"><div class="hgh"><div class="eyebrow" style="color:#d8d5ee">Resultat pr. måned før kurs · faktisk mod budget · t.kr.</div><div class="hgl"><span><i style="background:#B9A8FF"></i>Faktisk</span><span><i style="background:#F2C46B"></i>Budget</span></div></div>'
  /* R1089: hele året mod hele budgettet (før kurs) — ikke tallene til i dag mod budgettet for hele den løbende måned */
  + '<div class="hsum"><div><b>' + nf(resA + erAar) + '</b>Forventet 31.12 før kurs</div><div><b style="color:#F2C46B">' + nf(budA) + '</b>Budget ' + AAR + '</div><div><b style="color:' + (resA + erAar >= budA ? '#8ff0bd' : '#ffa2ab') + '">' + (resA + erAar >= budA ? '+' : '−') + nf(Math.abs(resA + erAar - budA)) + '</b>' + (resA + erAar >= budA ? 'over budgettet' : 'under budgettet') + '</div></div>'
  + bars({ dark: 1, mode: 'gruppe', stille: 1, diff: 1, baand: 1, nu: L, h: 320, labels: MON.slice(0, L + 1).map(function(m, i){ return i === L ? m + '*' : m; }), aria: 'Resultat pr. måned før kurs, faktisk mod budget; den løbende måned er forventet',
      series: [{ name: 'Faktisk', color: '#B9A8FF', values: MON.slice(0, L + 1).map(function(_, i){ return i === L ? M.v('res','F',i) + M.v('res','B',i) + M.v('res','K',i) : M.v('res','F',i); }) }, { name: 'Budget', color: '#F2C46B', values: MON.slice(0, L + 1).map(function(_, i){ return M.v('res','Bu',i); }) }] })
  + '<p class="fk" style="color:#c9c5e6;max-width:none">* ' + MDR[L].charAt(0).toUpperCase() + MDR[L].slice(1) + ' er forventet: afrejste og bookede rejser, drift og løn som ' + MDR[Math.max(0, L - 1)] + (L === 11 ? ' plus bankens kvartalsgebyrer' : '') + '. Kursgevinst og erstatning er ikke med i søjlerne.</p>'
  + '</div></div>'
  + '<div class="gk">'
  /* R1090: hvert felt står med sin periode; tallet og budgettet dækker de samme, afsluttede måneder */
  + (function(){ var n = Math.max(1, L), per = '1. jan – ' + fd(mdSlut(n - 1)), oF = M.sum('oms','F',0,n), dbF = M.sum('db','F',0,n), kF = M.sum('kap','F',0,n), rF = M.sum('res','F',0,n);
      return gk('Omsætning · ' + per, nf(oF), 'afrejste rejser · budget ' + nf(omsB), afv(oF, omsB, 1, 1))
        + gk('Dækningsbidrag · ' + per, nf(dbF), 'dækningsgrad ' + pct(dbF, oF) + ' · budget ' + nf(dbB), afv(dbF, dbB, 1, 1))
        + gk('Løn og drift · ' + per, nf(kF), 'betalt fra banken · budget ' + nf(kapB), afv(kF, kapB, 0, 1))
        + gk('Driftsresultat · ' + per, nf(rF), 'dækningsbidrag minus løn og drift · budget ' + nf(resB), afv(rF, resB, 1, 1)); })()
  + gk('Kursgevinst · 1. jan – ' + (nbD || '—'), nf(M.kursNu), (nbD ? 'valutakontiene til Nationalbankens kurs ' + nbD + (D.nbLive ? '' : ' (øjebliksbillede)') + ' · endelig med kursen 31.12' : 'mangler kurser'))
  + (function(){ var I = intern(), mest = I.diff >= 0 ? 'Rasmus' : 'Wendie';
      return '<button class="glass" data-go="ejere" style="text-align:left;color:inherit;cursor:pointer"><div class="l">Intern balance · 1. jan – ' + fd(I.sidste) + '</div><div class="v">' + nf(Math.abs(I.diff)) + '</div><div class="u">' + mest + ' har brugt mest på studieture og køb · Wendie ' + nf(I.P.WEN.sum) + ' · Rasmus ' + nf(I.P.RAS.sum) + ' · Emilie ' + nf(I.P.EMI.sum) + '</div></button>'; })()
  + '</div>'
  + '<div class="grid">'
  + '<div class="card"><div class="ch"><span class="t">Måned for måned</span><span class="s">Faktiske tal · rejser efter afrejsedato, udgifter efter bankdato</span><span class="r"><button class="btn l" data-go="budget">Åbn budget & resultat</button></span></div>'
  + '<div class="mgrid">' + MON.map(function(mm, i){ if(i > L) return ''; var o = M.v('oms','F',i), d = M.v('db','F',i), k = M.v('kap','F',i), r = d - k;
      return '<div class="mf"><div class="m"><span>' + mm + '</span>' + (i === L ? '<span class="pill a">til ' + fd(M.sidste) + '</span>' : '') + '</div><div class="v ' + (r < 0 ? 'bad' : '') + '">' + nf(r) + '</div>'
      + '<dl><dt>Omsætning</dt><dd>' + nf(o) + '</dd><dt>Dækningsbidrag</dt><dd>' + nf(d) + '</dd><dt>Løn og drift</dt><dd>' + nf(k) + '</dd></dl>'
      + '<div class="bar"><i style="width:' + (Math.abs(r) / maxR * 100).toFixed(0) + '%;background:' + (r < 0 ? 'var(--bad)' : 'var(--vio)') + '"></i></div></div>'; }).join('') + '</div>'
  + '<p class="note">Det store tal er månedens resultat før kurs og skat.</p></div>'
  + '<div class="card"><div class="ch"><span class="t">Omsætning pr. afrejsemåned</span><span class="s">Norge og Danmark · afrejste rejser</span></div>'
  + bars({ labels: MON.slice(0, L + 1), aria: 'Omsætning pr. måned delt på MN og MD', baand: 1, h: 230, series: [{ name: 'MN · Norge', color: 'var(--vio)', values: M.R['1020'].F.slice(0, L + 1) }, { name: 'MD · Danmark', color: 'var(--teal)', values: M.R['1010'].F.slice(0, L + 1) }] }) + '</div>'
  + '<div class="grid g3">'
  + [['MN · Norge', ['MN','NO'], mn, 'var(--vio)'], ['MD · Danmark', ['MD','HQ'], md, 'var(--teal)']].map(function(x){ var r = D.rejser.filter(function(q){ return x[1].indexOf(q.br) >= 0 && q.afrejse <= M.sidste; }), d = sum(r, function(q){ return q.db_dkk; });
      return '<div class="card kpi"><div class="l">' + x[0] + '</div><div class="v">' + nf(x[2]) + '</div><div class="u">' + r.length + ' rejser afrejst</div><div style="margin:12px 0 10px">' + hbar(x[2], Math.max(mn, md), x[3]) + '</div>'
      + '<dl style="margin:0;display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:13px;color:var(--ink2)"><dt>Dækningsbidrag</dt><dd style="margin:0;font-weight:600;color:var(--ink)">' + nf(d) + '</dd><dt>Dækningsgrad</dt><dd style="margin:0;font-weight:600;color:var(--ink)">' + pct(d, x[2]) + '</dd><dt>Snit pr. rejse</dt><dd style="margin:0;font-weight:600;color:var(--ink)">' + nf(x[2] / r.length) + '</dd></dl></div>'; }).join('')
  + '<div class="card kpi" style="background:#f1fafa"><div class="l">Resten af året · booket</div><div class="v">' + nf(bO) + '</div><div class="u">' + M.antal.booket + ' rejser, der ikke er afrejst endnu</div><div style="margin:12px 0 10px">' + hbar(bO, Math.max(mn, md), 'var(--teal)') + '</div>'
  + '<dl style="margin:0;display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:13px;color:var(--ink2)"><dt>Forventet dækningsbidrag</dt><dd style="margin:0;font-weight:600;color:var(--ink)">' + nf(bO - bD) + '</dd><dt>Dækningsgrad</dt><dd style="margin:0;font-weight:600;color:var(--ink)">' + pct(bO - bD, bO) + '</dd></dl><p class="note">Booket er ikke talt med i tallene ovenfor.</p></div>'
  + '</div>'
  + '<div class="card"><div class="ch"><span class="t">Kræver dig</span><span class="c">' + todo.length + '</span></div>'
  + todo.map(function(t){ return '<button class="row" data-go="' + t[6] + '"><span class="ic ' + t[0] + '" aria-hidden="true">' + t[1] + '</span><span class="a"><b>' + t[2] + '</b><span>' + esc(t[3]) + '</span></span><span class="z ' + t[7] + '">' + t[4] + '<small>' + t[5] + '</small></span></button>'; }).join('') + '</div>'
  + '</div>';
}

/* ── BUDGET & RESULTAT: ét år ad gangen. Budgettet fyldes ud: realiseret → booket → skøn ── */
var LAG = [['F','Realiseret','#6C4FE0'],['B','Booket','#1B9AAA'],['K','Skøn','#c5bfdb']];
function fyld(M, id, bud){ var f = M.sum(id,'F',0,12), b = M.sum(id,'B',0,12), k = M.sum(id,'K',0,12), mx = Math.max(f + b + k, bud || 0) || 1;
  return '<div class="fillw" title="Realiseret ' + nf(f) + ' · booket ' + nf(b) + ' · skøn ' + nf(k) + (bud ? ' · budget ' + nf(bud) : '') + '"><div class="fill"><i style="width:' + (f / mx * 100).toFixed(1) + '%;background:#6C4FE0"></i><i style="width:' + (b / mx * 100).toFixed(1) + '%;background:#1B9AAA"></i><i style="width:' + (k / mx * 100).toFixed(1) + '%;background:repeating-linear-gradient(135deg,#c5bfdb 0 4px,#ddd8ec 4px 8px)"></i></div>' + (bud ? '<span class="mk" style="left:calc(' + (bud / mx * 100).toFixed(1) + '% - 1px)"></span>' : '') + '</div>'; }
function spark(M, id, col){ var v = MON.map(function(_, i){ return M.v(id,'F',i) + M.v(id,'B',i) + M.v(id,'K',i); }), mx = Math.max.apply(null, v.map(Math.abs).concat([1]));
  return '<svg width="96" height="24" viewBox="0 0 96 24" aria-hidden="true">' + v.map(function(x, i){ var h = Math.max(1.5, Math.abs(x) / mx * 22), real = i <= M.LM; return '<rect x="' + (i * 8) + '" y="' + (24 - h).toFixed(1) + '" width="6" height="' + h.toFixed(1) + '" rx="1.5" fill="' + (real ? col : '#d5d0e6') + '"/>'; }).join('') + '</svg>'; }
function ktRaekke(M, id, navn, o){
  o = o || {}; var f = M.sum(id,'F',0,12), b = M.sum(id,'B',0,12), k = M.sum(id,'K',0,12), bu = M.sum(id,'Bu',0,12), tot = f + b + k, harBud = M.Y === 2026;
  var kl = o.kl || '', tag = o.knap ? 'button' : 'div', tom = !tot && !bu && !o.kl;
  if(S.vis === 'mdr'){
    return '<' + tag + ' class="kr km ' + kl + (tom ? ' tom' : '') + '"' + (o.knap ? ' data-konto="' + id + '"' : '') + '><span class="nm">' + navn + '</span>'
      + MON.map(function(_, i){ var F = M.v(id,'F',i), B = M.v(id,'B',i), K = M.v(id,'K',i), t = F + B + K, c = !t ? '' : (K && !F && !B) ? ' sk' : (B && !F) ? ' bk' : '';
          return '<span class="n' + c + '" title="' + MON[i] + ': realiseret ' + nf(F) + ' · booket ' + nf(B) + ' · skøn ' + nf(K) + '">' + (t ? tk(t) : '·') + '</span>'; }).join('')
      + '<span class="n"><b>' + tk(tot) + '</b></span></' + tag + '>';
  }
  return '<' + tag + ' class="kr kb ' + kl + (tom ? ' tom' : '') + '"' + (o.knap ? ' data-konto="' + id + '"' : '') + '><span class="nm">' + navn + '</span>'
    + '<span class="x1">' + (o.ingenSpark ? '' : spark(M, id, o.farve || '#6C4FE0')) + '</span>'
    + '<span class="n">' + (f ? nf(f) : '<span class="dim">—</span>') + '</span><span class="n x2" style="color:#0f6a76">' + (b ? nf(b) : '<span class="dim">—</span>') + '</span><span class="n x2 dim" style="font-style:italic">' + (k ? nf(k) : '—') + '</span>'
    + '<span class="n"><b>' + nf(tot) + '</b></span><span class="x1">' + fyld(M, id, harBud ? bu : 0) + '</span>'
    + '<span class="n">' + (harBud ? (bu ? nf(bu) : '<span class="dim">—</span>') : '<span class="dim">—</span>') + '</span><span class="n">' + (harBud && bu ? afv(tot, bu, o.indt) : '') + '</span></' + tag + '>';
}
/* afvigelse som rolig tekst: «78 t under budget» */
function afvT(f, b, indt){ if(!b) return ''; var d = f - b; if(Math.abs(d) < 500) return '<span class="dim">på budget</span>'; var godt = indt ? d >= 0 : d <= 0;
  return '<span class="' + (godt ? 'good' : 'bad') + '">' + kort(Math.abs(d)).replace('-', '') + (d > 0 ? ' over' : ' under') + '</span>'; }
function lagTxt(M, id){ var f = M.sum(id,'F',0,12), b = M.sum(id,'B',0,12), k = M.sum(id,'K',0,12), t = [];
  if(f) t.push('Realiseret <b>' + nf(f) + '</b>'); if(b) t.push('Booket <b>' + nf(b) + '</b>'); if(k) t.push('Skøn <b>' + nf(k) + '</b>'); return t.join(' · '); }
function kaRaekke(M, k, s){
  var f = M.sum(k,'F',0,12), tot = M.sum(k,'A',0,12), bu = M.sum(k,'Bu',0,12), er26 = M.Y === 2026, ingen = s.id === 'dir', tom = !tot && !bu;
  if(ingen) return '<div class="ka tom"><span class="nm"><span class="mono">' + k + '</span>' + esc(knavn(k)) + '</span><span class="n q x2">—</span><span class="n fv">—</span><span class="x1"></span><span class="n q x2">—</span><span class="av x2 dim" style="font-weight:400">se Saldobalance</span></div>';
  return '<button class="ka' + (tom ? ' tom' : '') + '" data-konto="' + k + '" aria-expanded="' + (S.aaben === k) + '"><span class="nm"><span class="mono">' + k + '</span>' + esc(knavn(k)) + (M.usik[k] ? ' <span class="pill a">usikker</span>' : '') + '</span>'
    + '<span class="n q x2">' + (f ? nf(f) : '—') + '</span><span class="n fv">' + (tot ? nf(tot) : '—') + '</span><span class="x1">' + (tot || bu ? fyld(M, k, er26 ? bu : 0) : '') + '</span>'
    + '<span class="n q x2">' + (er26 && bu ? nf(bu) : '—') + '</span><span class="av x2">' + (er26 ? afvT(tot, bu, s.indt) : '') + '</span></button>';
}
function roSektion(M, s){
  var tot = M.sum(s.id,'A',0,12), bu = M.sum(s.id,'Bu',0,12), er26 = M.Y === 2026, konti = M.konti(s), mdr = S.vis === 'mdr';
  var hoved = '<div class="sekh"><div><div class="sn"><i style="background:' + s.farve + '"></i>' + s.navn + '</div><div class="ss">' + lagTxt(M, s.id) + '</div></div>'
    + '<div class="sr"><div class="sv">' + nf(tot) + '</div><div class="ss">' + (er26 && bu ? 'budget ' + nf(bu) + ' · ' + afvT(tot, bu, s.indt) : 'forventet ' + M.Y) + '</div></div><div class="sb">' + fyld(M, s.id, er26 ? bu : 0) + '</div></div>';
  var hd = mdr ? '<div class="kr km hd"><span>Konto</span>' + MON.map(function(mm){ return '<span class="n">' + mm + '</span>'; }).join('') + '<span class="n">I alt</span></div>'
    : '<div class="ka hd"><span>Konto</span><span class="n x2">Realiseret</span><span class="n">Forventet</span><span class="x1">Udfyldt</span><span class="n x2">Budget</span><span class="av x2">Mod budget</span></div>';
  return '<section class="sekc">' + hoved + hd + konti.map(function(k){
      var r = mdr ? (s.id === 'dir' ? '<div class="kr km tom"><span class="nm"><span class="mono">' + k + '</span>' + esc(knavn(k)) + '</span><span class="dim" style="grid-column:2/-1;font-size:12px">fordeles ikke pr. konto endnu — se Saldobalance</span></div>' : ktRaekke(M, k, '<span class="mono">' + k + '</span>' + esc(knavn(k)), { knap: 1, indt: s.indt, farve: s.farve })) : kaRaekke(M, k, s);
      return r + (S.aaben === k && s.id !== 'dir' ? kontoDetalje(M, k, s) : ''); }).join('') + '</section>';
}
function roBaand(M, navn, id, under){
  var tot = M.sum(id,'A',0,12), bu = M.sum(id,'Bu',0,12), er26 = M.Y === 2026;
  return '<section class="band"><div><div class="sn">' + navn + '</div><div class="ss">' + lagTxt(M, id) + (under ? ' · ' + under : '') + '</div></div>'
    + '<div class="sr"><div class="sv">' + nf(tot) + '</div><div class="ss">' + (er26 && bu ? 'budget ' + nf(bu) + ' · ' + afvT(tot, bu, 1).replace('class="good"', 'style="color:#8ff0bd"').replace('class="bad"', 'style="color:#ffa2ab"').replace('class="dim"', '') : 'forventet ' + M.Y) + '</div></div>'
    + '<div class="sb">' + (S.vis === 'mdr' ? ktRaekke(M, id, '', { indt: 1 }).replace('<span class="nm"></span>', '<span class="nm" style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#cfc8f2">Måned for måned</span>') : fyld(M, id, er26 ? bu : 0)) + '</div></section>';
}
function kontoDetalje(M, k, s){
  var lin = (D.budget.linjer || {})[k], er26 = M.Y === 2026, md = S.aabenMd, oms = k === '1010' || k === '1020';
  var linjer = function(i){ if(i == null || i < 0) return '';
    if(oms){ var grp = k === '1020' ? ['MN','NO'] : ['MD','HQ'], kilde = er26 ? D.rejser.map(function(r){ return { ref: r.ref_no, navn: r.navn, d: r.afrejse, br: r.br, v: +r.omsaetning_dkk, st: r.afrejse <= M.sidste ? 'afrejst' : 'booket' }; }) : D.solgt.filter(function(r){ return +r.afrejse.slice(0,4) === M.Y; }).map(function(r){ return { ref: r.ref, navn: r.navn, d: r.afrejse, br: r.br, v: r.dkk, st: 'booket' }; });
      var rr = kilde.filter(function(r){ return +r.d.slice(5,7) - 1 === i && grp.indexOf(r.br) >= 0; }).sort(function(a, b){ return a.d.localeCompare(b.d); });
      return '<div class="sc" style="margin-top:10px;background:#fff;border-radius:14px"><table><tr><th>Rejse</th><th class="l">Afrejse</th><th class="l">Status</th><th>Omsætning</th></tr>' + rr.map(function(r){ return '<tr class="klik" data-rejse="' + r.ref + '"><td><b>' + esc(r.navn || '—') + '</b> <span class="mono dim">' + r.ref + '</span></td><td class="l">' + fd(r.d) + '</td><td class="l"><span class="pill ' + (r.st === 'booket' ? 't' : 'v') + '">' + r.st + '</span></td>' + td(r.v) + '</tr>'; }).join('')
        + (rr.length ? '<tr class="sum"><td>' + rr.length + ' rejser i ' + MON[i].toLowerCase() + '</td><td></td><td></td>' + td(sum(rr, function(r){ return r.v; })) + '</tr>' : '<tr><td colspan="4" class="dim">Ingen rejser i ' + MON[i].toLowerCase() + '.</td></tr>') + '</table></div>'; }
    if(!er26) return '<p class="note">' + MON[i] + ' ' + M.Y + ' er et skøn — der er ingen posteringer endnu.</p>';
    var bl = D.bank.filter(function(l){ return kontoAf(l) === k && +l.d.slice(5,7) - 1 === i; }).sort(function(a, b){ return a.d.localeCompare(b.d); });
    return '<div class="sc" style="margin-top:10px;background:#fff;border-radius:14px"><table><tr><th>Dato</th><th class="l">Bankkonto</th><th class="l">Tekst</th><th class="l">Person</th><th class="l">Bilag</th><th>Beløb</th></tr>'
      + bl.map(function(l){ return '<tr><td>' + fd(l.d) + '</td><td class="l mono dim">' + l.k + '</td><td class="wrapc">' + esc(l.t) + '</td><td class="l">' + (l.p ? PERS[l.p] || l.p : '') + '</td><td class="l">' + (l.bl ? '<span class="pill g" title="' + esc(l.bl) + '">✓ bilag</span>' : kraeverBilag(l) ? '<span class="pill r">mangler</span>' : '<span class="dim">—</span>') + '</td>' + td(-l.dkk) + '</tr>'; }).join('')
      + (bl.length ? '<tr class="sum"><td>' + bl.length + ' posteringer</td><td></td><td></td><td></td><td></td>' + td(-sum(bl, function(l){ return l.dkk; })) + '</tr>' : '<tr><td colspan="6" class="dim">Ingen posteringer i ' + MON[i].toLowerCase() + (i > M.LM ? ' endnu — beløbet er et skøn fra budgettet.' : '.') + '</td></tr>') + '</table></div>'; };
  return '<div class="det"><div class="ch" style="margin:8px 0 10px"><span class="t">' + k + ' ' + esc(knavn(k)) + '</span><span class="s">Klik en måned for at se posteringerne' + (lin && er26 ? ' · budgetlinjer: ' + esc(lin.join(' · ')) : '') + '</span><span class="r"><button class="btn l" data-fold="b">Fold ind ✕</button></span></div>'
    + '<div class="mgrid">' + MON.map(function(mm, i){ var F = M.v(k,'F',i), B = M.v(k,'B',i), K = M.v(k,'K',i), bu = M.v(k,'Bu',i), gang = i === M.LM, st = i < M.LM ? 'realiseret' : gang ? 'til ' + fd(M.sidste) : (B ? 'booket' : 'skøn');
        return '<button class="mf' + (i > M.LM ? ' fr' : '') + (md === i ? ' on' : '') + '" data-kmd="' + i + '"><div class="m"><span>' + mm + '</span></div><div class="v">' + nf(gang ? F + B : F + B + K) + '</div><div class="x">' + st + (er26 && bu ? ' · budget ' + nf(bu) : '') + '</div></button>'; }).join('') + '</div>'
    + linjer(md) + '</div>';
}
function sBudget(){
  var Y = S.aar, M = model(Y), L = M.LM, aar = aarListe(), er26 = Y === 2026;
  var A = function(id){ return M.sum(id,'A',0,12); }, F = function(id){ return M.sum(id,'F',0,12); }, Bu = function(id){ return M.sum(id,'Bu',0,12); };
  var oms = A('oms'), db = A('db'), kap = A('kap'), res = A('res'), fOms = F('oms'), fDb = F('db'), fKap = F('kap'), fRes = fDb - fKap;
  var rejser = M.antal.afrejst + M.antal.booket, lon = A('lon'), mark = sum(['2800','2801','2802','2821'], function(k){ return A(k); });
  var erN = er26 ? erstatning(M.sidste) : 0, erA = er26 ? erstatning() : 0, smN = MDR[Math.max(0, M.LM - 1)];
  var h1 = er26 ? hero('Budget & resultat ' + Y + ' · kun ejere', mio(fRes + erN + M.kursNu + M.veksNu + M.ovrNu) + ' kr. i dag — ' + mio(res + erA + M.kursNu + M.veksNu + M.ovrNu) + ' forventet før skat.', calc([['Realiseret til ' + fd(M.sidste), nf(fRes)], ['+ Booket · solgt, ikke afrejst', nf(M.sum('res','B',0,12))], ['+ Skøn · resten af året som ' + smN, nf(M.sum('res','K',0,12))], ['= Forventet resultat før kurs', nf(res), 'st'], ['+ Forsikringserstatning', nf(erA)], ['+ Kursgevinst valutakonti', nf(M.kursNu)], [(M.veksNu <= 0 ? '− Tab' : '+ Gevinst') + ' ved veksling mellem egne konti', nf(Math.abs(M.veksNu))], [(M.ovrNu <= 0 ? '− Kurstab' : '+ Kursgevinst') + ' og gebyr på kundebetalinger, retur og refusion', nf(Math.abs(M.ovrNu))], ['= Forventet før afskrivninger og skat', nf(res + erA + M.kursNu + M.veksNu + M.ovrNu), 'st'], ['Budget ' + Y + ' · uden kurs', nf(Bu('res')), 'lt']]))
    : hero('Budget & resultat ' + Y + ' · kun ejere', mio(M.sum('oms','B',0,12)) + ' kr. er booket for ' + Y + '.', calc([['Booket omsætning · ' + M.antal.booket + ' rejser', nf(M.sum('oms','B',0,12))], ['Skøn for resten · sat som 2026', nf(M.sum('oms','K',0,12))], ['= Forventet omsætning ' + Y, nf(oms), 'st'], ['Budget for ' + Y, 'ikke lagt endnu', 'lt']]));
  var faner = '<div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 16px"><span class="seg dk">' + aar.map(function(y){ return '<button data-aar="' + y + '" class="' + (y === Y ? 'on' : '') + '">' + y + '</button>'; }).join('') + '</span><span style="font-size:12.5px;color:#c9c5e6">Et nyt år får sin egen side, så snart den første rejse med afrejse det år er solgt (' + (aar[aar.length - 1] + 1) + ' er ikke oprettet endnu).</span></div>';
  var nt = '<div class="gk">'
    + gk('Omsætning', nf(oms), er26 ? 'realiseret ' + nf(fOms) : 'heraf booket ' + nf(M.sum('oms','B',0,12)), er26 ? afv(oms, Bu('oms'), 1, 1) : '')
    + gk('Dækningsbidrag', nf(db), 'dækningsgrad ' + pct(db, oms), er26 ? afv(db, Bu('db'), 1, 1) : '')
    + gk('Løn og drift', nf(kap), pct(kap, oms) + ' af omsætningen', er26 ? afv(kap, Bu('kap'), 0, 1) : '')
    + gk('Resultat før renter', nf(res), 'resultatgrad ' + pct(res, oms), er26 ? afv(res, Bu('res'), 1, 1) : '')
    + gk('Løn i % af dækningsbidrag', pct(lon, db), 'løn ' + nf(lon))
    + gk('Marketing i % af omsætning', pct(mark, oms), 'marketing ' + nf(mark))
    + gk('Rejser', rejser, 'snit ' + nf(oms / (rejser || 1)) + ' kr. · DB ' + nf(db / (rejser || 1)) + ' pr. rejse')
    + gk('Nulpunkt', nf(db ? kap / (db / oms) : 0), 'omsætning, der dækker løn og drift')
    + '</div>';
  var tr = function(navn, id, minus, kl){ var v = A(id), f = F(id), mx = oms || 1;
    return '<span class="' + (kl || '') + '">' + navn + '</span><span class="tr"><i style="left:0;width:' + (Math.abs(f) / mx * 100).toFixed(1) + '%;background:' + (minus ? '#c5bfdb' : '#6C4FE0') + '"></i><i style="left:' + (Math.abs(f) / mx * 100).toFixed(1) + '%;width:' + (Math.abs(v - f) / mx * 100).toFixed(1) + '%;background:repeating-linear-gradient(135deg,' + (minus ? '#dcd7ea' : '#b5a6f0') + ' 0 4px,#f3f1f9 4px 8px)"></i></span><b class="' + (kl || '') + (v < 0 ? ' bad' : '') + '">' + (minus ? '− ' : '') + nf(v) + '</b>'; };
  var trappe = '<div class="card"><div class="ch"><span class="t">Fra omsætning til resultat</span><span class="s">Hele ' + Y + ' · fuld farve = realiseret, skraveret = booket og skøn</span></div><div class="wf">'
    + tr('Omsætning', 'oms') + tr('Direkte omkostninger', 'dir', 1) + tr('Dækningsbidrag', 'db', 0, 'res') + SEK.slice(2, 6).map(function(s){ return tr(s.navn, s.id, 1); }).join('') + tr('Resultat før renter', 'res', 0, 'res') + '</div></div>';
  var status = '<div class="card"><div class="ch"><span class="t">Året fyldes ud</span><span class="s">Resultat pr. måned efter status</span></div>'
    + bars({ labels: MON, h: 250, aria: 'Resultat pr. måned efter status', under: MON.map(function(_, i){ return i < L ? 'realiseret' : i === L ? 'i gang' : 'fremtid'; }),
        series: LAG.map(function(l){ return { name: l[1], color: l[2], values: MON.map(function(_, i){ return M.v('res', l[0], i); }) }; }) }) + '</div>';
  var tabel = '<div class="ro"><div class="roh"><h2>Resultatopgørelse ' + Y + '</h2><div style="display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center"><span class="lg">' + LAG.map(function(l){ return '<span><i style="background:' + l[2] + '"></i>' + l[1] + '</span>'; }).join('') + (er26 ? '<span><i style="background:#8683a0;width:2px;border-radius:1px"></i>Budget</span>' : '') + '</span>'
    + '<span class="seg" style="background:rgba(255,255,255,.7)"><button data-vis="aar" class="' + (S.vis === 'aar' ? 'on' : '') + '">Året</button><button data-vis="mdr" class="' + (S.vis === 'mdr' ? 'on' : '') + '">Måned for måned</button></span></div></div>'
    + roSektion(M, SEK[0]) + roSektion(M, SEK[1]) + roBaand(M, 'Dækningsbidrag', 'db', 'dækningsgrad <b>' + pct(db, oms) + '</b>')
    + SEK.slice(2, 6).map(function(s){ return roSektion(M, s); }).join('') + roBaand(M, 'Resultat før renter', 'res', 'resultatgrad <b>' + pct(res, oms) + '</b>')
    + '<p class="note" style="padding:0 8px;color:#55526b">Klik en konto for at se månederne, og en måned for at se posteringerne. ' + (S.vis === 'mdr' ? 'Tal i tusinde kr. · blågrøn = booket · skraveret = skøn. ' : '') + 'Omsætning og direkte omkostninger følger afrejsedatoen (1010 = MD, 1020 = MN). Løn står på 2210 med det, banken har betalt.'
    + (er26 ? ' I de realiserede direkte omkostninger er ' + nf(M.skoenIDir) + ' kr. endnu ikke betalt eller ikke fundet i banken.' : ' Skøn = 2026-niveau.') + '</p></div>';
  var sikker = '';
  if(er26){
    var HOJ = ['MN1658','MN1689','MN1678','MD2106','MD1976','MD1987'], hr = D.rejser.filter(function(r){ return HOJ.indexOf(r.ref_no) >= 0; }), dg0 = M.sum('db','F',0,12) / M.sum('oms','F',0,12);
    var hDb = sum(hr, function(r){ return r.db_dkk; }), hRis = sum(hr, function(r){ return r.db_dkk - r.omsaetning_dkk * dg0; });
    var dolf = sum(D.rejser, function(r){ return r.omkostning_dkk; }) - sum(D.rejser, function(r){ return r.kob_dolphin; }), ude = sum(D.rejser, function(r){ return r.udestaaende_dkk; });
    var kS = M.sum('kap','K',0,12), snit = M.sum('kap','F',L - 6,L) / 6, eKurs = econ('fin');
    var flise = function(l, v, u, c){ return '<div style="background:' + (c || 'var(--soft)') + ';border-radius:18px;padding:16px 18px"><div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="u">' + u + '</div></div></div>'; };
    var pkt = function(ik, kl, t, u, z, zs){ return '<div class="row"><span class="ic ' + kl + '" aria-hidden="true">' + ik + '</span><span class="a"><b>' + t + '</b><span style="white-space:normal">' + u + '</span></span><span class="z">' + z + '<small>' + (zs || '') + '</small></span></div>'; };
    sikker = '<div class="card"><div class="ch"><span class="t">Hvad bliver resultatet for ' + Y + '?</span><span class="s">Før skat · det, der afgør tallet</span></div>'
      + '<div class="grid g3" style="gap:12px;margin-bottom:14px">' + flise('Forsigtigt', nf(res - hRis), 'hvis de seks rejser mangler indkøb · uden kurs') + flise('Forventet · uden kurs', nf(res), 'realiseret + booket + resten af året som ' + MDR[Math.max(0, L - 1)], '#ece7fd') + flise('Med kurs, veksling og erstatning', nf(res + erstatning() + M.kursNu + M.veksNu + M.ovrNu), 'kursgevinst ' + nf(M.kursNu) + (harKurs() ? ' · kurs ' + fd(nbSidste()) : '') + ' · veksling ' + (M.veksNu < 0 ? '−' : '') + nf(Math.abs(M.veksNu)) + ' · erstatning ' + nf(erstatning())) + '</div>'
      + pkt('?', 'r', 'Seks rejser med meget højt dækningsbidrag', hr.map(function(r){ return r.ref_no + ' ' + esc(r.navn.split(',')[0]) + ' (oms. ' + nf(r.omsaetning_dkk) + ', indkøb ' + nf(r.kob_dolphin) + ')'; }).join(' · ') + '. Afbestilt med beløbet beholdt — eller mangler indkøbet i Dolphin?', 'op til −' + nf(hRis), 'DB i dag ' + nf(hDb))
      + pkt('±', 'r', 'Kursgevinst eller kurstab', 'Vores beregning giver +' + nf(M.kurs[9] || 0) + ' pr. 30. sep. e-conomic viser ' + nf(eKurs) + ' for samme periode. Skal afklares med Martinsen (primokursen på NOK-kontoen).', nf((M.kurs[9] || 0) - eKurs), 'forskel pr. 30. sep')
      + pkt('📅', 'a', 'Resten af året er skøn', 'Udgifter fra ' + fd(M.sidste) + ' til nytår er sat som ' + MDR[Math.max(0, L - 1)] + ' igen plus bankens kvartalsgebyrer i december (Wendie 6.12.2026). De seneste seks hele måneder har i snit kostet ' + nf(snit) + ' kr. om måneden.', nf(kS), 'skøn for udgifter')
      + pkt('$', 'a', 'Ubetalte leverandørregninger følger kursen', 'Udestående er regnet med ydelsernes kronebeløb i Panda. Én procents kursændring flytter ca. ' + nf(ude / 100) + ' kr.', nf(ude), 'udestående i alt')
      + pkt('⇄', 'v', 'Kontant eller periodiseret', 'Udgifterne står i den måned, de er betalt: revisor ' + nf(udgAf('3640')) + ', Adtention ' + nf(udgAf(/adtention/i)) + ' og forsikringer ' + nf(udgAf('3650')) + ' dækker delvist andre perioder. Du afgør, hvordan det skal vises.', '', 'din afgørelse')
      + pkt(bankKontrol().afv.length ? '!' : '✓', bankKontrol().afv.length ? 'r' : 'g', 'Det, der er på plads', bankTekst() + ' Rejseomkostningerne afviger samlet ' + nf(Math.abs(dolf)) + ' kr. fra Dolphins indkøb på ' + mio(sum(D.rejser, function(r){ return r.kob_dolphin; })) + ' kr. ' + valutaTekst(), '', bankKontrol().afv.length ? 'tjek bankkonti' : 'afstemt')
      + '</div>';
  }
  return h1 + faner + nt + '<div class="grid">' + sikker + '<div class="grid g2">' + trappe + status + '</div>' + tabel
    + (er26 ? '' : '<div class="card"><div class="ch"><span class="t">Hvornår sælger vi?</span><span class="s">Salg i 2026 pr. bookingmåned — grundlaget for et bedre skøn end «som 2026»</span></div>' + bars({ labels: MON, h: 200, aria: 'Salg pr. bookingmåned 2026', series: [{ name: 'Solgt i måneden', color: 'var(--teal)', values: MON.map(function(_, i){ return sum(D.solgt.filter(function(x){ return +x.solgt.slice(5,7) === i + 1; }), function(x){ return x.dkk; }); }) }], legende: 1 }) + '</div>')
    + '</div>';
}

/* ── SALDOBALANCE: e-conomics saldobalance, konto for konto, ved siden af vores tal ── */
/* ── saldobalance: posteringer bag hver konto, vores mod e-conomic ── */
function sekAf(k){ return SEK.filter(function(x){ return +k >= x.fra && +k <= x.til; })[0]; }
function vLin(k, mi){ var M = model(2026);
  if(k === '1010' || k === '1020'){ var g = k === '1020' ? ['MN','NO'] : ['MD','HQ'];
    return D.rejser.filter(function(r){ return g.indexOf(r.br) >= 0 && r.afrejse <= M.sidste && +r.afrejse.slice(5,7) - 1 === mi; }).map(function(r){ return { d: r.afrejse, t: (r.navn || '') + ' · ' + r.ref_no, b: +r.omsaetning_dkk, kilde: 'afrejse' }; }); }
  var kgl = k === '3628' ? (D.kortgebyr || []).filter(function(x){ return +x.d.slice(5,7) - 1 === mi; }).map(function(x){ return { d: x.d, t: 'Kortgebyr på kundebetaling · ' + x.ref + (x.psp ? ' · ' + x.psp : ''), b: x.b, kilde: 'kundebetaling' }; }) : [];
  return kgl.concat(D.bank.filter(function(l){ return kontoAf(l) === k && +l.d.slice(5,7) - 1 === mi; }).map(function(l){ return { d: l.d, t: l.t + (l.mv ? ' (moms ' + nf(l.mv) + ' trukket fra)' : ''), b: -l.dkk - (l.mv || 0), kilde: l.k }; })); }
function eLin(k, mi){ var q = sekAf(k), f = q && q.indt ? -1 : 1; return D.epost.filter(function(e){ return e.k === k && +e.d.slice(5,7) - 1 === mi; }).map(function(e){ return { d: e.d, t: e.t, b: e.b * f, kilde: 'bilag ' + e.bi }; }); }
function parr(a, e){ /* samme beløb i samme måned = samme postering */
  var brugt = {}; a.forEach(function(x){ x.m = false; for(var i = 0; i < e.length; i++) if(!brugt[i] && Math.abs(e[i].b - x.b) < 0.011){ brugt[i] = 1; x.m = true; break; } });
  /* samme postering, men vores beløb er inkl. 25 % moms (e-conomic bogfører uden moms) */
  a.forEach(function(x){ x.moms = 0; if(x.m) return; for(var i = 0; i < e.length; i++) if(!brugt[i] && Math.abs(e[i].b * 1.25 - x.b) < 0.03){ brugt[i] = 1; x.m = true; x.moms = x.b - e[i].b; e[i].moms = 1; break; } });
  e.forEach(function(y, i){ y.m = !!brugt[i]; }); }
function kontoSam(k){
  var s = sekAf(k), vores = !(s.id === 'dir' || s.id === 'fin' || /Periodisering/.test(knavn(k))), oms = s.id === 'oms', v = [], e = [], kunV = 0, kunE = 0, nV = 0, nE = 0, moms = 0, nM = 0;
  for(var i = 0; i < 9; i++){ var a = vores ? vLin(k, i) : [], b = i < 3 ? eLin(k, i) : []; v.push(sum(a, function(x){ return x.b; })); e.push(i < 3 ? sum(b, function(x){ return x.b; }) : null);
    if(i < 3 && vores && !oms){ parr(a, b); a.forEach(function(x){ if(!x.m){ kunV += x.b; nV++; } if(x.moms){ moms += x.moms; nM++; } }); b.forEach(function(x){ if(!x.m){ kunE += x.b; nE++; } }); } }
  var e9 = econ(k) || 0, v9 = vores ? rng(v, 0, 9) : null, eQ1 = rng(e, 0, 3), vQ1 = vores ? rng(v, 0, 3) : null;
  return { k: k, s: s, vores: vores, oms: oms, v: v, e: e, v9: v9, e9: e9, d9: vores ? v9 - e9 : null, vQ1: vQ1, eQ1: eQ1, dQ1: vores ? vQ1 - eQ1 : null, dRest: vores ? (v9 - vQ1) - (e9 - eQ1) : null, kunV: kunV, kunE: kunE, nV: nV, nE: nE, moms: moms, nM: nM };
}
function samTekst(c){
  if(!c.vores) return c.s.id === 'dir' ? 'Vores direkte omkostninger kan ikke deles på denne konto endnu. e-conomic har ' + nf(c.e9) + ' kr. jan–sep.' : 'Vi har ingen posteringer på kontoen. e-conomic har ' + nf(c.e9) + ' kr. jan–sep.';
  if(Math.abs(c.d9) < 1) return 'Stemmer for jan–sep.';
  var t = 'Vi har ' + nf(Math.abs(c.d9)) + ' kr. ' + (c.d9 > 0 ? 'mere' : 'mindre') + ' end e-conomic for jan–sep. ';
  if(c.oms) return t + 'Vi tæller omsætningen i afrejsemåneden; e-conomic bogfører på salgsdatoen og flytter med periodisering (1040/1041), så månederne kan ikke sammenlignes linje for linje.';
  t += 'Jan–mar: ' + (Math.abs(c.dQ1) < 1 ? 'stemmer' : (c.dQ1 > 0 ? '+' : '−') + nf(Math.abs(c.dQ1))) + (c.nM ? ' — heraf ' + nf(c.moms) + ' kr. moms på ' + c.nM + ' posteringer (vi har beløbet inkl. moms)' : '') + (c.nV || c.nE ? ' (' + (c.nV ? c.nV + ' posteringer kun hos os, ' + nf(c.kunV) + ' kr.' : '') + (c.nV && c.nE ? ' · ' : '') + (c.nE ? c.nE + ' kun i e-conomic, ' + nf(c.kunE) + ' kr.' : '') + ')' : '') + '. ';
  t += 'Apr–sep: ' + (Math.abs(c.dRest) < 1 ? 'stemmer' : (c.dRest > 0 ? '+' : '−') + nf(Math.abs(c.dRest))) + ' — her har vi kun e-conomics total, ikke posteringerne.';
  return t;
}
function saldoDetalje(k){
  var c = kontoSam(k), md = S.smd, tab = function(titel, l, farve, tom){ return '<div style="background:#fff;border-radius:14px;min-width:0"><div style="padding:10px 14px 4px;font:700 11px/1.2 Inter;letter-spacing:.14em;text-transform:uppercase;color:' + farve + '">' + titel + ' · ' + nf(sum(l, function(x){ return x.b; })) + '</div><div class="sc"><table><tr><th>Dato</th><th class="l">Tekst</th><th>Beløb</th></tr>'
    + l.sort(function(a, b){ return a.d.localeCompare(b.d); }).map(function(x){ return '<tr><td>' + fd(x.d) + '</td><td class="wrapc" style="min-width:150px">' + esc(x.t) + ' <span class="mono dim">' + esc(x.kilde) + '</span>' + (x.m === false ? ' <span class="pill a">kun her</span>' : '') + (x.moms ? ' <span class="pill v">' + (x.moms === 1 ? 'uden moms' : 'inkl. moms ' + nf(x.moms)) + '</span>' : '') + '</td>' + td(x.b) + '</tr>'; }).join('')
    + (l.length ? '' : '<tr><td colspan="3" class="dim">' + tom + '</td></tr>') + '</table></div></div>'; };
  var under = '';
  if(md != null){ var a = c.vores ? vLin(k, md) : [], b = md < 3 ? eLin(k, md) : []; if(md < 3 && c.vores && !c.oms) parr(a, b); else { a.forEach(function(x){ delete x.m; }); b.forEach(function(x){ delete x.m; }); }
    under = '<div class="grid g2" style="gap:12px;margin-top:10px">' + tab('Vores · ' + MON[md].toLowerCase(), a, '#6C4FE0', c.vores ? 'Ingen posteringer.' : 'Fordeles ikke på denne konto.') + tab('e-conomic · ' + MON[md].toLowerCase(), b, '#a8660a', md < 3 ? 'Ingen posteringer.' : 'Posteringerne efter 31. marts ligger ikke i Databanken — kun totalen fra saldobalancen.') + '</div>'; }
  return '<div class="det"><div class="ch" style="margin:8px 0 6px"><span class="t">' + k + ' ' + esc(knavn(k)) + '</span><span class="r"><button class="btn l" data-fold="s">Fold ind ✕</button></span></div><p style="margin:0 0 12px;font-size:13.5px;color:var(--ink)">' + samTekst(c) + '</p>'
    + '<div class="mgrid">' + MON.slice(0, 9).map(function(mm, i){ var d = c.e[i] == null || !c.vores ? null : c.v[i] - c.e[i];
        return '<button class="mf' + (md === i ? ' on' : '') + '" data-smd="' + i + '"><div class="m"><span>' + mm + '</span></div><div class="v">' + (c.vores ? nf(c.v[i]) : '—') + '</div><div class="x">e-conomic ' + (c.e[i] == null ? 'ukendt' : nf(c.e[i])) + (d == null ? '' : Math.abs(d) < 1 ? ' · stemmer' : ' · ' + (d > 0 ? '+' : '−') + nf(Math.abs(d))) + '</div></button>'; }).join('')
      + '<div class="mf" style="background:#14121f;color:#fff;padding:8px 10px;border-radius:11px"><div class="m" style="color:#cfcbe6"><span>Jan–sep</span></div><div class="v">' + (c.vores ? nf(c.v9) : '—') + '</div><div class="x" style="color:#cfcbe6">e-conomic ' + nf(c.e9) + '</div></div></div>'
    + under + '</div>';
}
function saldoOpsum(M){
  var P = 9, v9 = function(id){ return M.sum(id,'F',0,P); }, led = [['Dækningsbidrag', v9('db') - econ('db'), 1], ['Lønninger', v9('lon') - econ('lon')], ['Salgs- og rejseomkostninger', v9('salg') - econ('salg')], ['Lokaleomkostninger', v9('lok') - econ('lok')], ['Administration', v9('adm') - econ('adm')]];
  var tot = v9('res') - econ('res'), mx = Math.max.apply(null, led.map(function(l){ return Math.abs(l[1]); }));
  var konti = []; SEK.slice(2, 6).forEach(function(s){ M.konti(s).forEach(function(k){ var c = kontoSam(k); if(c.vores && Math.abs(c.d9) >= 1) konti.push(c); }); }); konti.sort(function(a, b){ return Math.abs(b.d9) - Math.abs(a.d9); });
  var kmx = konti.length ? Math.abs(konti[0].d9) : 1;
  return '<div class="card"><div class="ch"><span class="t">Opsummering · hvor ligger forskellene?</span><span class="s">Resultat før afskrivninger, jan–sep</span><span class="r"><span class="pill ' + (Math.abs(tot) < 1 ? 'g' : 'a') + '">Vores resultat er ' + nf(Math.abs(tot)) + ' kr. ' + (tot >= 0 ? 'højere' : 'lavere') + ' end e-conomic</span></span></div>'
    + '<div class="grid g2" style="gap:26px"><div><div class="kpi" style="margin-bottom:8px"><div class="l">Sådan opstår forskellen</div></div>'
    + led.map(function(l){ var godt = l[2] ? l[1] >= 0 : l[1] <= 0, virk = l[2] ? l[1] : -l[1];
        return '<div style="display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:4px 12px;align-items:center;padding:6px 0;font-size:13.5px"><span>' + l[0] + (l[2] ? '' : ' <span class="dim">· vi har ' + (l[1] >= 0 ? 'mere' : 'mindre') + '</span>') + '</span><b style="text-align:right" class="' + (virk >= 0 ? 'good' : 'bad') + '">' + (virk >= 0 ? '+' : '−') + nf(Math.abs(virk)) + '</b><span style="grid-column:1/3">' + hbar(l[1], mx, virk >= 0 ? 'var(--good)' : 'var(--bad)') + '</span></div>'; }).join('')
    + '<div style="display:flex;justify-content:space-between;border-top:1px solid #dcd8ea;padding-top:8px;margin-top:4px;font-weight:700"><span>Virkning på resultatet</span><span class="' + (tot >= 0 ? 'good' : 'bad') + '">' + (tot >= 0 ? '+' : '−') + nf(Math.abs(tot)) + '</span></div>'
    + '<p class="note">Grøn = trækker vores resultat op i forhold til e-conomic, rød = trækker ned.</p></div>'
    + '<div><div class="kpi" style="margin-bottom:8px"><div class="l">De ti konti med størst forskel · klik for posteringerne</div></div>'
    + konti.slice(0, 10).map(function(c){ return '<button class="row" data-skonto="' + c.k + '" data-hop="1" style="grid-template-columns:minmax(0,1fr) auto;padding:7px 0"><span class="a"><b style="font-size:13.5px"><span class="mono dim">' + c.k + '</span> ' + esc(knavn(c.k)) + '</b><span style="white-space:normal">Jan–mar ' + (Math.abs(c.dQ1) < 1 ? 'stemmer' : (c.dQ1 > 0 ? '+' : '−') + nf(Math.abs(c.dQ1))) + (c.nM ? ' · moms ' + nf(c.moms) : '') + (c.nV ? ' · ' + c.nV + ' kun hos os' : '') + (c.nE ? ' · ' + c.nE + ' kun i e-conomic' : '') + ' · apr–sep ' + (c.dRest > 0 ? '+' : '−') + nf(Math.abs(c.dRest)) + '</span>' + hbar(c.d9, kmx, c.d9 > 0 ? '#6C4FE0' : '#C77D0A') + '</span><span class="z">' + (c.d9 > 0 ? '+' : '−') + nf(Math.abs(c.d9)) + '<small>vores ' + nf(c.v9) + '</small></span></button>'; }).join('')
    + '</div></div>'
    + '<p class="note">' + (D.epostTil && econPr() && D.epostTil >= econPr() ? 'e-conomics posteringer ligger i Panda for hele perioden til ' + fd(econPr()) + '.' : 'e-conomics posteringer ligger i Panda til og med ' + (D.epostTil ? fd(D.epostTil) : '—') + '. Efter den dato kendes kun totalen pr. konto fra saldobalancen (pr. ' + fd(econPr()) + '), så de måneder kan ikke spores linje for linje endnu. Et nyt udtræk af «Posteringer» fra e-conomic løser det.') + ' Vores drift står uden den moms, vi kan trække fra (R1091, se siden Moms) — e-conomic har ' + nf(D.saldo.filter(function(x){ return x.nr === '6903'; })[0].per) + ' kr. i købsmoms jan–sep.</p></div>';
}
/* ═══ BALANCE — R1092 (Wendie 08.12.2026): Pandas balanceposter holdt op mod e-conomic. Første udgave: tallene først, design senere. ═══ */
function balPr(d){
  var salg = {}, bet = {}, R = { solgtIkkeAfrejst: 0, modtagetForud: 0, levForud: 0, debitor: 0, nK: 0, nL: 0 }, sk = {}, sl = {};
  (D.forud || []).forEach(function(x){ if(!x.d || x.d > d) return;
    if(x.a === 'salg'){ salg[x.r] = (salg[x.r] || 0) + x.b; if(x.af > d) R.solgtIkkeAfrejst += x.b; }
    else if(x.a === 'kunde'){ if(x.af >= AAR + '-01-01') bet[x.r] = (bet[x.r] || 0) + x.b; if(x.af > d){ R.modtagetForud += x.b; sk[x.r] = 1; } }
    else if(x.a === 'leverandoer' && x.af > d){ R.levForud += x.b; sl[x.r] = 1; } });
  Object.keys(salg).forEach(function(r){ R.debitor += salg[r] - (bet[r] || 0); });
  R.nK = Object.keys(sk).length; R.nL = Object.keys(sl).length;
  return R;
}
function balKort(){
  var E = D.ebal; if(!E || !(D.forud || []).length) return '';
  var pr = E.pr, K = E.konti, e = function(k){ return K[k] ? +K[k].ytd : 0; }, ep = function(k){ return K[k] ? +K[k].per : 0; };
  var A = balPr(pr), N = balPr(API.idag), bank = function(kk){ return sum(D.bank.filter(function(l){ return l.k === kk && l.d <= pr; }), function(l){ return l.dkk; }); };
  var moms9 = sum(D.bank.filter(function(l){ return l.d <= pr && kontoAf(l); }), function(l){ return l.mv || 0; }), momsN = sum(D.bank.filter(function(l){ return kontoAf(l); }), function(l){ return l.mv || 0; });
  var tilg9 = sum(D.bank.filter(function(l){ return l.kat === 'mellemregning' && String(l.gl || '') === '5650' && l.d <= pr; }), function(l){ return -l.dkk; }), tilgN = sum(D.bank.filter(function(l){ return l.kat === 'mellemregning' && String(l.gl || '') === '5650'; }), function(l){ return -l.dkk; });
  var diff = function(a, b){ if(a == null || b == null) return ''; var x = a - b; return Math.abs(x) < 1 ? '<span class="pill g">stemmer</span>' : '<span class="pill ' + (Math.abs(x) < 1000 ? '' : 'a') + '">' + (x > 0 ? '+' : '−') + nf(Math.abs(x)) + '</span>'; };
  var rk = function(navn, v, ec, nu, note){ return '<tr><td class="wrapc" style="text-align:left"><b>' + navn + '</b>' + (note ? '<br><span class="dim">' + note + '</span>' : '') + '</td><td>' + (v == null ? '' : nf(v)) + '</td><td>' + (ec == null ? '<span class="dim">—</span>' : nf(ec)) + '</td><td>' + diff(v, ec) + '</td><td>' + (nu == null ? '' : nf(nu)) + '</td></tr>'; };
  return '<div class="card pad0"><div class="ch"><span class="t">Vores balance mod e-conomic</span><span class="s">Pr. ' + fd(pr) + ' · e-conomic inkl. kassekladde · sidste kolonne er Panda i dag</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th><th>Panda ' + fd(pr) + '</th><th>e-conomic ' + fd(pr) + '</th><th>Forskel</th><th>Panda i dag</th></tr>'
    + rk('Danske Bank DKK · bevægelse i året', bank('DB-DKK'), ep('5822'), null, 'konto 5822')
    + rk('Revolut DKK · bevægelse i året', bank('REV-DKK'), ep('5830'), null, 'konto 5830')
    + rk('Mastercard · bevægelse i året', bank('DB-MC'), ep('6885'), null, 'konto 6885')
    + rk('Solgt, ikke afrejst', A.solgtIkkeAfrejst, -(e('6834') + e('6837')), N.solgtIkkeAfrejst, 'salgspris for rejser med afrejse efter datoen · konto 6834 + 6837')
    + rk('Tilgodehavende hos kunder', A.debitor, e('5610') + e('5600'), N.debitor, 'salgspris minus modtagne betalinger · konto 5610 + 5600. Martinsen afstemmer først kontoen til Dolphins debitorliste ved årsafslutningen')
    + rk('Modtaget forud fra kunder', A.modtagetForud, -(e('6834') + e('6837')) - e('5610') - e('5600'), N.modtagetForud, A.nK + ' rejser · betalinger for rejser, der ikke er afrejst')
    + rk('Betalt forud til leverandører', A.levForud + foerAar(pr), e('5661'), N.levForud + foerAar(API.idag), A.nL + ' rejser · konto 5661 · inkl. betalinger fra før årets start')
    + rk('Andre tilgodehavender', tilg9, null, tilgN, 'konto 5650 · fx beløb trukket ved en fejl, som skal retur')
    + rk('Købsmoms i året', moms9, e('6903'), momsN, 'konto 6903')
    + rk('Moms til gode, netto', e('6901') + moms9 + e('6917'), e('6901') + e('6903') + e('6917'), null, 'primo ' + nf(e('6901')) + ' + købsmoms − betalt ' + nf(-e('6917')))
    + '</table></div><p class="note">Bankkontiene i kroner skal stemme på øret. Valutakontiene er ikke med her, fordi forskellen dér er kurs (se Valutakurs). Forudbetalinger opgøres forskelligt: Martinsen bogfører hele salgsprisen og et tilgodehavende, Panda tæller de penge, der er kommet ind.</p></div>';
}
/* ═══ ÅRET — R1098 (Wendie 09.12.2026): side om side med Martinsen frem til deres bogføringsdato, derefter Pandas egne tal i realtid, og året samlet. ═══ */
function dagEfter(d){ var x = new Date(Date.UTC(+d.slice(0,4), +d.slice(5,7) - 1, +d.slice(8,10) + 1)); return x.toISOString().slice(0,10); }
function foerAar(d){ return sum(D.rejser.filter(function(r){ return r.afrejse > d; }), function(r){ return r.foer_aar_dkk || 0; }); }
function aarKort(M){
  if(!D.econ['1010']) return '';
  var pr = (D.ebal && D.ebal.pr) || (AAR + '-09-30'), P = +pr.slice(5,7), k9 = (M.kurs[P] || 0) + ((M.veks || {})[P] || 0) + ((M.ovr || {})[P] || 0), kN = (M.kursNu || 0) + (M.veksNu || 0) + (M.ovrNu || 0);
  var a = function(id){ return M.sum(id,'F',0,P); }, q = function(id){ return M.sum(id,'F',P,12); }, fra = dagEfter(pr);
  var fx = function(x){ return Math.abs(x) < 1 ? '<span class="pill g">stemmer</span>' : '<span class="pill ' + (Math.abs(x) < 1000 ? '' : 'a') + '">' + (x > 0 ? '+' : '−') + nf(Math.abs(x)) + '</span>'; };
  var rk = function(navn, v1, e1, v2, fed){ var b = fed ? ['<b>','</b>'] : ['',''];
    return '<tr><td class="wrapc" style="text-align:left">' + b[0] + navn + b[1] + '</td><td>' + b[0] + nf(v1) + b[1] + '</td><td>' + b[0] + nf(e1) + b[1] + '</td><td>' + fx(v1 - e1) + '</td><td>' + b[0] + nf(v2) + b[1] + '</td><td>' + b[0] + nf(v1 + v2) + b[1] + '</td></tr>'; };
  var led = [['Omsætning','oms'],['Direkte omkostninger','dir'],['Dækningsbidrag','db',1],['Lønninger','lon'],['Salgs- og rejseomkostninger','salg'],['Lokaleomkostninger','lok'],['Administration','adm'],['Resultat før afskrivninger','res',1]];
  return '<div class="card pad0"><div class="ch"><span class="t">Året · med Martinsen til ' + fd(pr) + ', derefter Panda i realtid</span><span class="s">Bank indlæst til og med ' + fd(M.sidste) + '</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th><th>Panda 1. jan – ' + fd(pr) + '</th><th>e-conomic 1. jan – ' + fd(pr) + '</th><th>Forskel</th><th>Panda ' + fd(fra) + ' – ' + fd(M.sidste) + '</th><th>Panda 1. jan – ' + fd(M.sidste) + '</th></tr>'
    + led.map(function(l){ return rk(l[0], a(l[1]), econ(l[1]), q(l[1]), l[2]); }).join('')
    + rk('Renter og valutakurs', k9, econ('fin'), kN - k9)
    + rk('Resultat før skat', a('res') + k9, econ('res') + econ('fin'), q('res') + kN - k9, 1)
    + '</table></div><p class="note">Kolonnerne til og med ' + fd(pr) + ' kan holdes op mod Martinsens bogføring. Kolonnen fra ' + fd(fra) + ' til i dag er kun Pandas tal og flytter sig, hver gang bank, betalinger og rejser opdateres: omsætning og direkte omkostninger tæller rejser, der er afrejst, og driften tæller banklinjer uden moms. Valutakurs er den beregnede kursgevinst på valutakontiene. Ekstraordinære poster hos Martinsen (konto 4620) er ikke med. Datoen flytter sig selv, når en ny saldobalance fra e-conomic læses ind.</p></div>';
}
/* ═══ BALANCEN MÅNED FOR MÅNED — R1098: Pandas balanceposter fra Martinsens bogføringsdato og frem til i dag. ═══ */
function balUdv(M){
  var E = D.ebal; if(!E || !(D.forud || []).length) return '';
  var pr = E.pr, P = +pr.slice(5,7), dd = [pr], i;
  for(i = P; i < 12; i++){ var ms = mdSlut(i); if(ms < API.idag) dd.push(ms); }
  dd.push(API.idag);
  var B = dd.map(function(d){ return balPr(d); });
  var bank = function(kk, d){ return sum(D.bank.filter(function(l){ return l.k === kk && l.d <= d; }), function(l){ return l.dkk; }); };
  var moms = function(d){ return sum(D.bank.filter(function(l){ return l.d <= d && kontoAf(l); }), function(l){ return l.mv || 0; }); };
  var tilg = function(d){ return sum(D.bank.filter(function(l){ return l.kat === 'mellemregning' && String(l.gl || '') === '5650' && l.d <= d; }), function(l){ return -l.dkk; }); };
  var resTil = function(d, j){ return j === dd.length - 1 ? M.sum('res','F',0,12) : M.sum('res','F',0,+d.slice(5,7)); };
  var rk = function(navn, f, note, fed){ return '<tr><td class="wrapc" style="text-align:left">' + (fed ? '<b>' + navn + '</b>' : navn) + (note ? '<br><span class="dim">' + note + '</span>' : '') + '</td>' + dd.map(function(d, j){ var v = f(d, j); return '<td>' + (fed ? '<b>' : '') + nf(v) + (fed ? '</b>' : '') + '</td>'; }).join('') + '</tr>'; };
  return '<div class="card pad0"><div class="ch"><span class="t">Balancen efter ' + fd(pr) + ' · måned for måned</span><span class="s">Kun Pandas tal · bank indlæst til og med ' + fd(M.sidste) + '</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th>' + dd.map(function(d, j){ return '<th>' + (j === dd.length - 1 ? 'I dag' : fd(d)) + '</th>'; }).join('') + '</tr>'
    + rk('Danske Bank DKK · bevægelse i året', function(d){ return bank('DB-DKK', d); })
    + rk('Revolut DKK · bevægelse i året', function(d){ return bank('REV-DKK', d); })
    + rk('Mastercard · bevægelse i året', function(d){ return bank('DB-MC', d); })
    + rk('Solgt, ikke afrejst', function(d, j){ return B[j].solgtIkkeAfrejst; }, 'salgspris for rejser med afrejse efter datoen')
    + rk('Tilgodehavende hos kunder', function(d, j){ return B[j].debitor; }, 'salgspris minus modtagne betalinger')
    + rk('Modtaget forud fra kunder', function(d, j){ return B[j].modtagetForud; }, 'betalinger for rejser, der ikke er afrejst')
    + rk('Betalt forud til leverandører', function(d, j){ return B[j].levForud + foerAar(d); }, 'betalinger for rejser, der ikke er afrejst')
    + rk('Andre tilgodehavender', tilg)
    + rk('Købsmoms i året', moms)
    + rk('Resultat før afskrivninger · 1. jan til datoen', resTil, 'uden valutakurs og erstatning', 1)
    + '</table></div><p class="note">Første kolonne er datoen for Martinsens seneste bogføring og kan holdes op mod kortet «Vores balance mod e-conomic». De næste kolonner er Pandas egne tal ved hver månedsafslutning og i dag. Valutakontiene er ikke med, fordi de afhænger af kursen (se Valutakurs).</p></div>';
}
/* ═══ BRO — R1092 (Wendie 09.12.2026): fra vores dækningsbidrag til Martinsens. Vi regner rejse for rejse; Martinsen bogfører køb ved betaling og flytter forudbetalt med én postering pr. kvartal (konto 5661). ═══ */
function broKort(M){
  var E = D.ebal; if(!E || !(D.forud || []).length || !D.econ['1010'] || !E.konti['5661']) return '';
  var pr = E.pr, P = +pr.slice(5,7), k5 = E.konti['5661'], eU = +k5.ytd, eP0 = +k5.ytd - +k5.per;
  var vO = M.sum('oms','F',0,P), vD = M.sum('dir','F',0,P), eO = econ('oms'), eD = econ('dir');
  var A = balPr(pr), vP0 = sum(D.rejser, function(r){ return r.foer_aar_dkk || 0; }), vFoer = sum(D.rejser.filter(function(r){ return r.afrejse > pr; }), function(r){ return r.foer_aar_dkk || 0; }), vU = A.levForud + vFoer;
  var efter = sum((D.forud || []).filter(function(x){ return x.a === 'leverandoer' && x.d > pr && x.af <= pr && x.af >= AAR + '-01-01'; }), function(x){ return x.b; });
  var dD = vD - eD, bU = eU - vU, bP = vP0 - eP0, rest = dD - bU - efter - bP;
  var fx = function(x){ return Math.abs(x) < 1 ? '<span class="pill g">stemmer</span>' : '<span class="pill ' + (Math.abs(x) < 1000 ? '' : 'a') + '">' + (x > 0 ? '+' : '−') + nf(Math.abs(x)) + '</span>'; };
  var rk = function(navn, v, e, fed){ return '<tr><td class="wrapc" style="text-align:left">' + (fed ? '<b>' + navn + '</b>' : navn) + '</td><td>' + nf(v) + '</td><td>' + nf(e) + '</td><td>' + fx(v - e) + '</td></tr>'; };
  var br = function(navn, x, note){ return '<tr><td class="wrapc" style="text-align:left" colspan="3"><b>' + navn + '</b><br><span class="dim">' + note + '</span></td><td>' + (x >= 0 ? '+' : '−') + nf(Math.abs(x)) + '</td></tr>'; };
  return '<div class="card pad0"><div class="ch"><span class="t">Dækningsbidrag · vores mod Martinsens</span><span class="s">1. jan – ' + fd(pr) + ' · e-conomic inkl. kassekladde</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th><th>Panda</th><th>e-conomic</th><th>Forskel</th></tr>'
    + rk('Omsætning (afrejste rejser)', vO, eO) + rk('Direkte omkostninger', vD, eD) + rk('Dækningsbidrag', vO - vD, eO - eD, 1)
    + '<tr><th class="l" colspan="3">Sådan opstår forskellen i direkte omkostninger</th><th>Kr.</th></tr>'
    + br('Betalt forud til leverandører pr. ' + fd(pr), bU, 'e-conomic konto 5661: ' + nf(eU) + ' · Panda, rejse for rejse: ' + nf(vU) + ' (' + A.nL + ' rejser' + (vFoer ? ', heraf ' + nf(vFoer) + ' betalt før årets start' : '') + '). Det e-conomic har mere stående som forudbetalt, mangler i deres omkostninger.')
    + br('Regninger for afrejste rejser, betalt efter ' + fd(pr), efter, 'Panda regner dem med på rejsen. e-conomic får dem først med, når de er betalt.')
    + br('Betalt forud ved årets start', bP, 'Panda: ' + nf(vP0) + ' · e-conomic konto 5661 primo: ' + nf(eP0))
    + br('Køb i perioden og øvrigt', rest, 'Erstatninger ført som indtægt hos Martinsen, kurs på valutabetalinger, rejser afrejst før årets start og poster uden rejse.')
    + '<tr><td class="wrapc" style="text-align:left" colspan="3"><b>Forskel i direkte omkostninger i alt</b></td><td><b>' + (dD >= 0 ? '+' : '−') + nf(Math.abs(dD)) + '</b></td></tr>'
    + '</table></div><p class="note">Princippet er det samme hos os og hos Martinsen: en rejse tæller, når kunden rejser. Panda lægger hver betaling på en rejse. Martinsen bogfører køb, når de betales, og flytter det forudbetalte med én samlet postering pr. kvartal. Den konto afstemmes først til Dolphin ved årsafslutningen, så forskellen her kan flytte sig i løbet af året.</p></div>';
}
var BANKKONTO = { '5822':'DB-DKK','5823':'DB-NOK','5824':'DB-USD','5830':'REV-DKK','5831':'REV-NOK','5832':'REV-USD','5833':'REV-EUR','5834':'REV-GBP','6885':'DB-MC' };
function sSaldo(){
  var M = model(2026), P = 9, v9 = function(id){ return M.sum(id,'F',0,P); };
  var sl = D.saldo, find = function(n){ return sl.filter(function(x){ return x.navn === n; })[0] || {}; }, acc = function(k){ return sl.filter(function(x){ return x.nr === k; })[0] || { ytd: 0, per: 0 }; };
  var likv = sum(['5822','5823','5824','5830','5831','5832','5833','5834'], function(k){ return acc(k).ytd; }), forud = -(acc('6834').ytd + acc('6837').ytd), lev = acc('5661').ytd, ek = -find('EGENKAPITAL I ALT').ytd, akt = find('AKTIVER I ALT').ytd;
  var eRes = econ('res'), vRes = v9('res'), eSkat = econ('resskat'), kurs9 = (M.kurs[9] || 0) + ((M.veks || {})[9] || 0) + ((M.ovr || {})[9] || 0);
  var diff = function(a, b, indt){ var d = a - b; return Math.abs(d) < 1 ? '<span class="pill g">stemmer</span>' : '<span class="pill ' + (Math.abs(d) < 1000 ? '' : 'a') + '">' + (d > 0 ? '+' : '−') + nf(Math.abs(d)) + '</span>'; };
  var q4 = function(id){ return M.sum(id,'F',P,12); }, kursN = (M.kursNu || 0) + (M.veksNu || 0) + (M.ovrNu || 0), prS = (D.ebal && D.ebal.pr) || '2026-09-30';
  var rk = function(navn, vores, eco, kl, bar, konto, eft){ var tag = konto ? 'button' : 'div';
    return '<' + tag + ' class="kr ks kq ' + (kl || '') + '"' + (konto ? ' data-skonto="' + konto + '" id="sk-' + konto + '" aria-expanded="' + (S.sk === konto) + '"' : '') + '><span class="nm">' + navn + '</span><span class="n">' + (vores == null ? '<span class="dim">—</span>' : nf(vores)) + '</span><span class="n">' + (eco == null ? '<span class="dim">—</span>' : nf(eco)) + '</span><span class="n">' + (vores == null || eco == null ? '' : diff(vores, eco)) + '</span>'
      + '<span class="n x2">' + (eft == null ? '<span class="dim">—</span>' : nf(eft)) + '</span><span class="n x2">' + (eft == null || vores == null ? '<span class="dim">—</span>' : nf(vores + eft)) + '</span></' + tag + '>'; };
  var res = '<div class="card pad0"><div class="ch"><span class="t">Resultatopgørelse</span><span class="s">Side om side til 30. sep · derefter Panda til ' + fd(M.sidste) + ' · klik en konto for måneder og posteringer</span></div><div class="kt">'
    + '<div class="kr ks kq hd"><span>Konto</span><span class="n">Vores jan–sep</span><span class="n">e-conomic jan–sep</span><span class="n">Forskel</span><span class="n x2">Vores ' + fd(dagEfter(prS)) + ' – ' + fd(M.sidste) + '</span><span class="n x2">Vores i år</span></div>'
    + SEK.map(function(s, si){ var konti = M.konti(s), fin = s.id === 'fin', dir = s.id === 'dir';
        var ud = rk('<span class="nm"><i class="dot" style="background:' + s.farve + '"></i>' + s.navn + '</span>', fin ? kurs9 : v9(s.id), econ(s.id), 'sek', undefined, undefined, fin ? kursN - kurs9 : q4(s.id))
          + konti.map(function(k){ var e = econ(k), per = /Periodisering/.test(knavn(k));
              return rk('<span class="mono">' + k + '</span>' + esc(knavn(k)), (fin || dir || per) ? null : v9(k), e == null ? 0 : e, (!e && !((fin || dir) ? 0 : v9(k)) && !((fin || dir || per) ? 0 : q4(k))) ? 'tom' : '', undefined, k, (fin || dir || per) ? null : q4(k)) + (S.sk === k ? saldoDetalje(k) : ''); }).join('');
        if(si === 1) ud += rk('Dækningsbidrag', v9('db'), econ('db'), 'bd', false, undefined, q4('db'));
        if(si === 5) ud += rk('Resultat før afskrivninger', vRes, eRes, 'bd', false, undefined, q4('res'));
        if(si === 6) ud += rk('Resultat før skat', vRes + kurs9, eSkat, 'bd', false, undefined, q4('res') + kursN - kurs9);
        return ud; }).join('')
    + '</div><p class="note">Vores omsætning og direkte omkostninger er opgjort efter afrejsedato og kan ikke deles på e-conomics konti endnu (periodisering 1040/1041 og 1360/1361 er Martinsens måde at nå samme princip). Renter og valutakurs: vores tal er den beregnede kursgevinst på valutakontiene pr. 30. sep; e-conomic viser et kurstab. Forskellen hænger sandsynligvis sammen med primokursen på NOK-kontoen (står under Afklaring).</p></div>';
  var bal = function(titel, fra, til){ var i0 = sl.findIndex(function(x){ return x.navn === fra; }), i1 = sl.findIndex(function(x){ return x.navn === til; });
    return '<div class="card pad0"><div class="ch"><span class="t">' + titel + '</span><span class="s">Saldo pr. 30. sep 2026 i e-conomic</span></div><div class="kt"><div class="kr ks hd"><span>Konto</span><span class="n">Saldo 30. sep</span><span class="n">Bevægelse i året</span><span class="n">Vores bevægelse</span><span class="x2"></span></div>'
      + sl.slice(i0 + 1, i1 + 1).map(function(x){
          if(x.t === 'h') return '<div class="kr ks sek"><span class="nm">' + esc(x.navn) + '</span><span></span><span></span><span></span><span class="x2"></span></div>';
          var passiv = titel === 'Passiver', f = passiv ? -1 : 1, bk = BANKKONTO[x.nr], vb = null, val = '';
          if(bk){ var a = D.bank.filter(function(l){ return l.k === bk && l.d <= '2026-09-30'; }); vb = sum(a, function(l){ return l.b; }); val = a.length ? a[0].v : ''; }
          return '<div class="kr ks ' + (x.t === 's' ? (/I ALT$/.test(x.navn) ? 'bd' : 'sek') : '') + '"><span class="nm">' + (x.nr ? '<span class="mono">' + x.nr + '</span>' : '') + esc(x.navn) + '</span><span class="n">' + nf(x.ytd * f) + '</span><span class="n">' + nf(x.per * f) + '</span>'
            + '<span class="n">' + (vb == null ? '' : nf(vb) + (val !== 'DKK' ? ' <span class="dim">' + val + '</span>' : '')) + '</span><span class="x2">' + (vb != null && val === 'DKK' ? diff(vb, x.per * (x.nr === '6885' ? -1 : 1)) : '') + '</span></div>'; }).join('') + '</div></div>'; };
  return hero('Saldobalance · e-conomic pr. 30. sep 2026', 'Vores tal mod e-conomic.', calc([['Vores resultat før afskrivninger · jan–sep', nf(vRes)], ['e-conomic · jan–sep', nf(eRes)], ['Forskel', (vRes - eRes >= 0 ? '+ ' : '− ') + nf(Math.abs(vRes - eRes)), 'st']]))
  + '<div class="gk">' + gk('Likvide beholdninger', nf(likv), 'bankkonti i e-conomic 30. sep') + gk('Forudbetalt af kunder', nf(forud), 'konto 6834 + 6837') + gk('Forudbetalt til leverandører', nf(lev), 'konto 5661') + gk('Egenkapital', nf(ek), 'soliditet ' + pct(ek, akt))
    + gk('Resultat e-conomic', nf(eSkat), 'før skat, jan–sep') + gk('Resultat vores', nf(vRes + kurs9), 'inkl. kurs og veksling ' + (kurs9 < 0 ? '−' : '') + nf(Math.abs(kurs9))) + gk('Dækningsgrad', pct(econ('db'), econ('oms')), 'vores: ' + pct(v9('db'), v9('oms'))) + gk('Aktiver i alt', nf(akt), 'balancesum 30. sep') + '</div>'
  + '<div class="grid">' + aarKort(M) + balKort() + balUdv(M) + broKort(M) + saldoOpsum(M) + res + '<div class="grid g2">' + bal('Aktiver', 'AKTIVER', 'AKTIVER I ALT') + bal('Passiver', 'PASSIVER', 'PASSIVER I ALT') + '</div></div>';
}

function sLev(){
  var alle = D.vp.map(function(v, i){ v.i = i; return v; }), aab = vpAabne();
  var forf = aab.filter(function(v){ return v.forfald <= T0; }), d30 = aab.filter(function(v){ return dage(v.forfald, T0) <= 30; });
  var liste = alle.filter(function(v){ return v.belob > 0; }).filter(function(v){ var st = vpStatus(v, v.i);
    return (S.lev === '30' ? st === 'aaben' && dage(v.forfald, T0) <= 30 : S.lev === 'alle' ? st === 'aaben' : S.lev === 'betalt' ? st === 'betalt' : st === 'afstemt') && (S.levVal === 'alle' || v.val === S.levVal); })
    .sort(function(a, b){ return a.forfald.localeCompare(b.forfald); });
  var kred = alle.filter(function(v){ return v.belob < 0; });
  var mdr = []; for(var k = 0; k < 8; k++){ var dd = new Date(Date.UTC(2026, 10 + k, 1)); mdr.push(dd.toISOString().slice(0, 7)); }
  var ser = [['USD','var(--vio)'],['EUR','var(--teal)'],['DKK','var(--amber)']].map(function(c){ return { name: c[0], color: c[1], values: mdr.map(function(mm, j){ return sum(aab.filter(function(v){ return v.val === c[0] && (j === 0 ? v.forfald.slice(0,7) <= mm : v.forfald.slice(0,7) === mm); }), function(v){ return v.dkk; }); }) }; });
  var behov = ['USD','EUR'].map(function(c){ return [c, sum(d30.filter(function(v){ return v.val === c; }), function(v){ return v.belob; }), sum(aab.filter(function(v){ return v.val === c; }), function(v){ return v.belob; })]; });
  var kode = function(v){ return '19NOV26' + (v.val === 'USD' ? 'RUSD' : v.val === 'EUR' ? 'REUR' : 'DK') + '-' + v.vendor.replace(/[^A-Za-z]/g, '').slice(0, 6); };
  var stSel = function(v){ var st = vpStatus(v, v.i); return '<select class="f s' + (st !== 'aaben' ? ' ch2' : '') + '" data-vp="' + v.i + '" aria-label="Status">' + [['aaben','Ubetalt'],['betalt','Betalt · mangler afstemning'],['afstemt','Afstemt']].map(function(o){ return '<option value="' + o[0] + '"' + (st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
  var ant = function(s){ return alle.filter(function(v){ return v.belob > 0 && vpStatus(v, v.i) === s; }).length; };
  return hero('Leverandørbetalinger', forf.length ? forf.length + ' betalinger er over forfald.' : 'Ingen betalinger over forfald.', calc([['Over forfald', nf(sum(forf, function(v){ return v.dkk; }))], ['Forfalder inden for 30 dage', nf(sum(d30, function(v){ return v.dkk; }) - sum(forf, function(v){ return v.dkk; }))], ['Senere', nf(sum(aab, function(v){ return v.dkk; }) - sum(d30, function(v){ return v.dkk; }))], ['= Udestående i alt · ' + aab.length + ' betalinger', nf(sum(aab, function(v){ return v.dkk; })), 'st'], ['Kilde: Dolphin 16. nov — betalinger fra den dag er ikke ført', '', 'lt']]))
  + '<div class="grid">'
  + '<div class="grid g4">' + kpi('Over forfald', forf.length, nf(sum(forf, function(v){ return v.dkk; })) + ' kr.', forf.length ? 'bad' : '') + behov.map(function(b){ return kpi(b[0] + '-behov, 30 dage', nf(b[1]), 'i alt udestående ' + nf(b[2]) + ' ' + b[0]); }).join('') + kpi('Kreditter til gode', nf(-sum(kred, function(v){ return v.dkk; })), kred.length + ' kreditter', 'good') + '</div>'
  + '<div class="grid g2"><div class="card"><div class="ch"><span class="t">Forfald fremad</span><span class="s">DKK pr. måned, delt på valuta · første søjle inkl. forfaldne</span></div>'
  + bars({ labels: mdr.map(function(mm){ return MON[+mm.slice(5)-1] + (mm.slice(0,4) === '2027' ? ' 27' : ''); }), aria: 'Leverandørbetalinger pr. forfaldsmåned og valuta', series: ser }) + '</div>'
  + '<div class="card"><div class="ch"><span class="t">Kreditter — husk at trække fra</span><span class="c">' + kred.length + '</span></div>'
  + kred.map(function(c){ var nx = aab.filter(function(v){ return v.vendor === c.vendor; }).sort(function(a, b){ return a.forfald.localeCompare(b.forfald); })[0];
      return '<div class="row"><span class="ic g" aria-hidden="true">↺</span><span class="a"><b>' + esc(c.vendor) + '</b><span>Fra ' + c.ref + ' · ' + esc(c.pax) + (nx ? ' → træk fra ' + nx.ref + ', forfald ' + fd(nx.forfald) : ' → ingen kommende betaling') + '</span></span><span class="z good">' + nf2(-c.belob) + ' ' + c.val + '<small>' + nf(-c.dkk) + ' kr.</small></span></div>'; }).join('')
  + '<p class="note">Dolphin registrerer ikke brugte kreditter. Kreditlisten i Panda (supplier_credits) er sandheden — fx står Stuba til rest EUR 320,49 dér.</p></div></div>'
  + '<div class="card pad0"><div class="ch"><span class="t">Betalinger</span><span class="c">' + liste.length + '</span><span class="s">' + nf(sum(liste, function(v){ return v.dkk; })) + ' kr.</span><span class="r">'
  + '<span class="seg">' + [['30','Forfald ≤ 30 dage'],['alle','Alle ubetalte'],['betalt','Mangler afstemning ' + ant('betalt')],['afstemt','Afstemt ' + ant('afstemt')]].map(function(b){ return '<button data-lev="' + b[0] + '" class="' + (S.lev === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</span>'
  + '<select class="f" id="levval" aria-label="Valuta"><option value="alle">Alle valutaer</option>' + opt(['USD','EUR','DKK'], S.levVal) + '</select></span></div>'
  + '<div class="sc"><table><tr><th>Leverandør · rejse</th><th class="l">Forfald</th><th class="l">Afrejse</th><th>Beløb</th><th>DKK</th><th class="l">Betalingskode</th><th class="l">Status</th></tr>'
  + liste.map(function(v){ var dg = dage(v.forfald, T0);
      return '<tr><td><b>' + esc(v.vendor) + '</b><br><span class="mono dim">' + v.ref + '</span> <span class="dim">' + esc(v.pax) + ' · ' + v.produkt + '</span></td>'
      + '<td class="l">' + fd(v.forfald) + ' <span class="pill ' + (dg <= 0 ? 'r' : dg <= 7 ? 'a' : '') + '">' + (dg < 0 ? -dg + ' dage over' : dg === 0 ? 'i dag' : 'om ' + dg + ' dage') + '</span></td><td class="l">' + fd(v.afrejse) + '</td>'
      + '<td><b>' + nf2(v.belob) + '</b> ' + v.val + '</td>' + td(v.dkk) + '<td class="l mono dim">' + kode(v) + '</td><td class="l">' + stSel(v) + '</td></tr>'; }).join('')
  + (liste.length ? '' : '<tr><td colspan="7" class="dim">Ingen betalinger i denne visning.</td></tr>') + '</table></div>'
  + '<p class="note">Status følger den nuværende side: Ubetalt → Betalt · mangler afstemning (kø til afstemning) → Afstemt. I Panda sætter Kvitto «afventer kontoudtog», og T-Rex sætter «afstemt», når banklinjen matcher. Betalingskoden er et forslag efter jeres mønster (dato + konto + leverandør). DKK er Dolphins kurs og kun vejledende.</p></div>'
  + '</div>';
}

function bankListe(){
  var q = S.bq.trim().toLowerCase();
  return D.bank.filter(function(l){ return (S.bacc === 'alle' || l.k === S.bacc) && (S.bkat === 'alle' || l.kat === S.bkat) && (S.bmon === 'alle' || +l.d.slice(5,7) === +S.bmon) && (!S.busik || /\?/.test(l.gl || '')) && (!S.bkonto || kontoAf(l) === S.bkonto) && (!S.bbilag || (kraeverBilag(l) && !l.bl))
    && (!q || (l.t + ' ' + (l.gl || '') + ' ' + (l.r || []).join(' ')).toLowerCase().indexOf(q) >= 0); }).sort(function(a, b){ return b.d.localeCompare(a.d) || a.i - b.i; });
}
function sBank(){
  var r = bankListe(), vis = r.slice(0, S.blim), us = usikre(), konti = Array.from(new Set(D.bank.map(function(l){ return l.k; }))).sort();
  var pk = konti.map(function(k){ var a = D.bank.filter(function(l){ return l.k === k; }); return [k, a.length, sum(a, function(l){ return l.b; }), a[0].v]; });
  return hero('Bank & afstemning', manglerBilag().length + ' posteringer mangler bilag.', calc([['Banklinjer siden 1. januar · ' + konti.length + ' konti', nf(D.bank.length)], ['Kontrolleret mod en saldo', (function(K){ return K.tjek.length ? (K.afv.length ? K.afv.length + ' afviger' : 'stemmer') + ' · ' + K.konti.length + ' af ' + BKONTI.length + ' konti' : 'ingen saldo at tjekke mod'; })(bankKontrol())], ['Mangler bilag · hele året', nf(manglerBilag().length)], ['Uden sikker konto', nf(us.length)]]))
  + '<div class="grid">'
  + (function(){ var kr = D.bank.filter(kraeverBilag), har = kr.filter(function(l){ return l.bl; }).length, trin = [['1','Kontoudtog ind','Du lægger kontoudtog og transaktionslister i «Til T-Rex».'],['2','Linjerne matches','Hver linje kobles til rejse, leverandør eller udgift ud fra betalingskode, beløb og tidligere mønstre.'],['3','Bilaget findes','Agenten leder i Databanken og i mailen, læser fakturaen, gemmer den og omdøber den til betalingskoden.'],['4','Konteres og huskes','Konto, person og rejse sættes efter reglerne. Hver rettelse fra dig bliver til en ny regel.'],['5','Kun undtagelser til dig','Du ser kun det, der ikke går op: mangler bilag, ukendt modpart eller beløb, der ikke stemmer.']];
      return '<div class="card"><div class="ch"><span class="t">Automatisk afstemning</span><span class="s">Sådan skal det køre, når agenten har opgaven — i dag er trin 3–5 kun delvist bygget</span><span class="r"><span class="pill g">' + har + ' med bilag</span><span class="pill r">' + (kr.length - har) + ' mangler bilag</span><span class="pill a">' + us.length + ' uden sikker konto</span></span></div>'
        + '<div class="grid g4" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))">' + trin.map(function(t){ return '<div style="background:var(--soft);border-radius:16px;padding:14px 16px"><div style="font:700 22px/1 \'Inter Tight\';color:var(--vio)">' + t[0] + '</div><div style="font-weight:600;margin:8px 0 4px">' + t[1] + '</div><div style="font-size:12.5px;color:var(--ink2);line-height:1.45">' + t[2] + '</div></div>'; }).join('') + '</div>'
        + '<p class="note">Et bilag er enten en fil i Databanken (Reconciliation/Documentation/2026 — ' + D.bilagFiler + ' filer, juli–november) eller et bilagsnummer i e-conomic (bogført til ' + fd(D.epostTil) + '). Overførsler kobles på betalingskoden, kortkøb på dato og navn, e-conomic på konto, dato og beløb. «≈» = valutakonto, fundet på dato og omregnet beløb. ' + D.bilagUbrugte.length + ' filer er ikke koblet til en linje endnu.</p></div>'; })()
  + '<div class="card pad0"><div class="ch"><span class="t">Kontoudtog</span><span class="s">Bevægelse 1. jan – ' + fd(model(2026).sidste) + ' i kontoens valuta · stemmer 1:1 med bankens filer</span></div><div class="sc"><table><tr><th>Konto</th><th>Linjer</th><th>Bevægelse</th><th class="l">Valuta</th><th class="l">Status</th></tr>'
  + pk.map(function(p){ return '<tr class="klik" data-bacc="' + p[0] + '"><td><b>' + p[0] + '</b></td><td>' + p[1] + '</td><td>' + nf2(p[2]) + '</td><td class="l">' + p[3] + '</td><td class="l"><span class="pill g">✓ afstemt mod kontoudtog</span></td></tr>'; }).join('') + '</table></div></div>'
  + '<div class="card pad0"><div class="ch"><span class="t">Banklinjer</span><span class="c">' + nf(r.length) + '</span><span class="s">' + nf(sum(r, function(l){ return l.dkk; })) + ' kr.</span><span class="r">'
  + (S.bkonto ? '<button class="btn l" data-act="bkontoX">Konto ' + S.bkonto + ' ✕</button>' : '') + '<span class="seg"><button data-busik="0" class="' + (!S.busik && !S.bbilag ? 'on' : '') + '">Alle</button><button data-busik="1" class="' + (S.busik ? 'on' : '') + '">Uden sikker konto ' + us.length + '</button><button data-bbilag="1" class="' + (S.bbilag ? 'on' : '') + '">Mangler bilag ' + manglerBilag().length + '</button></span>'
  + '<select class="f" id="bacc" aria-label="Bankkonto"><option value="alle">Alle konti</option>' + opt(konti, S.bacc) + '</select>'
  + '<select class="f" id="bkat" aria-label="Kategori"><option value="alle">Alle kategorier</option>' + opt(Object.keys(KAT), S.bkat, function(k){ return KAT[k]; }) + '</select>'
  + '<select class="f" id="bmon" aria-label="Måned">' + monOpt(S.bmon) + '</select><input class="f" id="bq" type="search" placeholder="Tekst, konto eller rejse" value="' + esc(S.bq) + '" style="width:180px"></span></div>'
  + '<datalist id="gll">' + D.gl.map(function(g){ return '<option value="' + g.konto + '">' + esc(g.navn) + '</option>'; }).join('') + '</datalist>'
  + '<div class="sc"><table><tr><th>Dato</th><th class="l">Tekst</th><th>Beløb</th><th>DKK</th><th class="l">Kategori</th><th class="l">Konto i e-conomic</th><th class="l">Person</th><th class="l">Tæller som</th><th class="l">Bilag</th><th class="l"></th></tr>'
  + vis.map(function(l){ var g = kontoAf(l);
      return '<tr><td>' + fd(l.d) + '<br><span class="mono dim">' + l.k + '</span></td><td class="wrapc">' + esc(l.t) + (l.r ? '<br>' + l.r.map(function(x){ return '<span class="pill v">' + x + '</span>'; }).join(' ') : '') + '<div class="fk">' + esc(forklar(l)) + '</div></td>'
      + '<td class="' + (l.b < 0 ? 'neg' : '') + '">' + nf2(l.b) + (l.v !== 'DKK' ? ' <span class="dim">' + l.v + '</span>' : '') + '</td><td class="' + (l.s ? 'est' : '') + '">' + nf2(l.dkk) + '</td>'
      + '<td class="l"><select class="f s' + (l.ret ? ' ch2' : '') + '" data-bf="kat" data-i="' + l.i + '" aria-label="Kategori">' + opt(Object.keys(KAT), l.kat, function(k){ return KAT[k]; }) + '</select></td>'
      + '<td class="l"><input class="f s' + (/\?/.test(l.gl || '') ? ' ch2' : '') + '" data-bf="gl" data-i="' + l.i + '" list="gll" value="' + esc(l.gl || '') + '" style="width:74px" aria-label="Konto"> <span class="dim" style="font-size:12px">' + esc(glNavn(l.gl)) + '</span></td>'
      + '<td class="l"><select class="f s" data-bf="p" data-i="' + l.i + '" aria-label="Person"><option value=""></option>' + opt(Object.keys(PERS), l.p || '', function(k){ return PERS[k]; }) + '</select></td>'
      + '<td class="l dim" style="font-size:12.5px">' + (g ? g + ' ' + esc(knavn(g)) : '—') + '</td><td class="l">' + (l.bl ? '<span class="pill g" title="' + esc(l.bl) + '">✓ ' + esc(l.bl.length > 22 ? l.bl.slice(0, 21) + '…' : l.bl) + '</span>' : kraeverBilag(l) ? '<span class="pill r">mangler</span>' : '<span class="dim">—</span>') + '</td><td class="l">' + (l.ret ? '<span class="pill g">rettet</span>' : '') + '</td></tr>'; }).join('')
  + '</table></div>' + (r.length > vis.length ? '<p class="note"><button class="btn l" data-act="bmere">Vis 150 flere</button> &nbsp;' + nf(vis.length) + ' af ' + nf(r.length) + '</p>' : '')
  + '<p class="note">Kursiv DKK = omregnet med fast kurs (skøn), ikke Nationalbankens kurs på dagen. «Tæller som» er kontoen i resultatopgørelsen; «—» = indgår ikke i resultatet (overførsler, udbytte, lån; kunder og leverandører tælles pr. rejse).</p></div>'
  + '</div>';
}

/* ═══ MOMS & BOGFØRING — R1091/R1092 (Wendie 08.12.2026): momsen regnes i Panda og holdes op mod Martinsen pr. kvartal;
   driftslinjerne vises som en bogføring efter e-conomics kontoplan (brutto, moms, uden moms) med bilag. Første udgave: data først, design senere. ═══ */
var MKODE = { I25: 'Dansk købsmoms 25 % · fuldt fradrag', REP: 'Repræsentation · 25 % af momsen', IY25: 'Ydelser fra udlandet · omvendt betalingspligt (netto 0)' };
function kvAf(d){ return Math.floor((+d.slice(5,7) - 1) / 3); }
function momsLinjer(){ return D.bank.filter(function(l){ return !!kontoAf(l); }); }
function sMoms(){
  var L = momsLinjer(), KV = ['1. kvartal','2. kvartal','3. kvartal','4. kvartal'], E = D.emoms, q = [0,1,2,3].map(function(){ return { I25: 0, REP: 0, IYb: 0, br: 0, n: 0, ub: 0 }; });
  L.forEach(function(l){ var x = q[kvAf(l.d)]; x.br += -l.dkk; x.n++; if(l.mk === 'I25') x.I25 += l.mv; if(l.mk === 'REP') x.REP += l.mv; if(l.mk === 'IY25') x.IYb += -l.dkk; if(!l.bl && l.dkk < 0) x.ub++; });
  var koeb = function(i){ return q[i].I25 + q[i].REP; }, v9 = koeb(0) + koeb(1) + koeb(2), e9 = E ? E.koeb.ytd : null, vH1 = koeb(0) + koeb(1);
  var iy9 = (q[0].IYb + q[1].IYb + q[2].IYb) * 0.25, tr = function(c){ return '<tr>' + c.join('') + '</tr>'; }, th = function(t, l){ return '<th' + (l ? ' class="l"' : '') + '>' + t + '</th>'; }, tl = function(t){ return '<td class="wrapc" style="text-align:left">' + t + '</td>'; };
  var fs = function(a, b){ if(a == null || b == null) return '<td></td>'; var d = a - b; return '<td>' + (Math.abs(d) < 1 ? '<span class="pill g">stemmer</span>' : '<span class="pill ' + (Math.abs(d) < 1000 ? '' : 'a') + '">' + (d > 0 ? '+' : '−') + nf(Math.abs(d)) + '</span>') + '</td>'; };
  var kvTab = '<div class="card pad0"><div class="ch"><span class="t">Momsopgørelse pr. kvartal</span><span class="s">Købsmoms på driften · vores beregning mod Martinsens bogføring (konto 6903)</span></div><div class="sc"><table>'
    + tr([th('Kvartal', 1), th('Købsmoms 25 %'), th('Repræsentation'), th('Vores købsmoms'), th('Martinsen'), th('Forskel'), th('Ydelser fra udlandet'), th('Erhvervelsesmoms 25 %'), th('Linjer')])
    + [0,1,2,3].map(function(i){ var mt = !E ? null : i === 2 ? E.koeb.q3 : null;
        return tr([tl('<button class="btn l" data-mkv="' + i + '">' + KV[i] + '</button>'), td(q[i].I25), td(q[i].REP), td(koeb(i), 'b'), '<td>' + (mt == null ? '<span class="dim">' + (i < 2 ? 'se 1. halvår' : 'ikke bogført') + '</span>' : nf(mt)) + '</td>', fs(mt == null ? null : koeb(i), mt), td(q[i].IYb), td(q[i].IYb * 0.25), '<td>' + q[i].n + '</td>']); }).join('')
    + tr([tl('<b>1. halvår</b>'), td(q[0].I25 + q[1].I25), td(q[0].REP + q[1].REP), td(vH1, 'b'), '<td>' + (E ? nf(E.koeb.h1) : '') + '</td>', fs(E ? vH1 : null, E ? E.koeb.h1 : null), td(q[0].IYb + q[1].IYb), td((q[0].IYb + q[1].IYb) * 0.25), '<td>' + (q[0].n + q[1].n) + '</td>'])
    + tr([tl('<b>Jan–sep</b>'), td(q[0].I25 + q[1].I25 + q[2].I25), td(q[0].REP + q[1].REP + q[2].REP), td(v9, 'b'), '<td>' + (E ? nf(e9) : '') + '</td>', fs(E ? v9 : null, e9), td(iy9 * 4), td(iy9), '<td>' + (q[0].n + q[1].n + q[2].n) + '</td>'])
    + '</table></div><p class="note">Erhvervelsesmoms (ydelser købt i udlandet, fx Google og Meta) beregnes og trækkes fra med samme beløb, så den ikke koster noget. Martinsen har ' + (E ? nf(E.erhverv) : '—') + ' kr. jan–sep (konto 6906/6907); vores beregning giver ' + nf(iy9) + ' kr. Betalt moms i året hos Martinsen (konto 6917): ' + (E ? nf(E.betalt) : '—') + ' kr. Januar–september er afstemt bilag for bilag mod Martinsens konto 6903; 4. kvartal er sat efter kontoen og rettes, når bilagene er læst.</p></div>';
  /* bogføring pr. konto: brutto, moms, uden moms — mod e-conomic jan–sep */
  var K = {}; L.forEach(function(l){ var k = kontoAf(l), x = K[k] || (K[k] = { br: 0, mv: 0, br9: 0, mv9: 0, n: 0, ub: 0, kode: {} }); x.br += -l.dkk; x.mv += l.mv; x.n++; if(l.d <= '2026-09-30'){ x.br9 += -l.dkk; x.mv9 += l.mv; } if(l.mk) x.kode[l.mk] = 1; if(!l.bl && l.dkk < 0) x.ub++; });
  (D.kortgebyr || []).forEach(function(g){ var x = K['3628'] || (K['3628'] = { br: 0, mv: 0, br9: 0, mv9: 0, n: 0, ub: 0, kode: {} }); x.br += g.b; x.n++; if(g.d <= '2026-09-30') x.br9 += g.b; });
  var ks = Object.keys(K).sort(), T = { br: 0, mv: 0, br9: 0, mv9: 0, e: 0, n: 0, ub: 0 };
  var ktTab = '<div class="card pad0"><div class="ch"><span class="t">Bogføring pr. konto</span><span class="s">Løn og drift fra banken efter e-conomics kontoplan · klik en konto for linjerne</span></div><div class="sc"><table>'
    + tr([th('Konto', 1), th('Momskode', 1), th('Inkl. moms · året'), th('Moms · året'), th('Uden moms · året'), th('Uden moms · jan–sep'), th('e-conomic · jan–sep'), th('Forskel'), th('Linjer'), th('Uden bilag')])
    + ks.map(function(k){ var x = K[k], e = econ(k) || 0, n9 = x.br9 - x.mv9; T.br += x.br; T.mv += x.mv; T.br9 += x.br9; T.mv9 += x.mv9; T.e += e; T.n += x.n; T.ub += x.ub;
        return tr([tl('<button class="btn l" data-bkonto="' + k + '"><span class="mono">' + k + '</span> ' + esc(knavn(k)) + '</button>'), tl(Object.keys(x.kode).join(', ') || '<span class="dim">ingen moms</span>'), td(x.br), td(x.mv), td(x.br - x.mv, 'b'), td(n9), td(e), fs(n9, e), '<td>' + x.n + '</td>', '<td>' + (x.ub ? '<span class="pill a">' + x.ub + '</span>' : '') + '</td>']); }).join('')
    + tr([tl('<b>I alt</b>'), '<td></td>', td(T.br, 'b'), td(T.mv, 'b'), td(T.br - T.mv, 'b'), td(T.br9 - T.mv9, 'b'), td(T.e, 'b'), fs(T.br9 - T.mv9, T.e), '<td>' + T.n + '</td>', '<td>' + (T.ub || '') + '</td>'])
    + '</table></div><p class="note">Udlæg til medarbejdere står som udgift på udgiftskontoen, som hos Martinsen, og samtidig på personen under Interne balancer. Kontoplaceringen følger Martinsen (Dolphin Dynamics og Klaviyo på 3605, Stormtex og IGO på 2800, kortgebyr på 3628). Konto 3628 indeholder også kortgebyr, som udbyderen har trukket på kundebetalinger (' + nf(sum(D.kortgebyr || [], function(g){ return g.b; })) + ' kr. i år) — det er ikke en banklinje.</p></div>';
  /* linjerne i det valgte kvartal */
  var kv = S.mkv == null ? String(Math.min(3, kvAf(model(2026).sidste))) : S.mkv, kode = S.mkode || 'moms', lim = S.mlim || 60;
  var ll = L.filter(function(l){ return (kv === 'alle' || kvAf(l.d) === +kv) && (kode === 'alle' || (kode === 'moms' ? !!l.mk : kode === 'ingen' ? !l.mk : kode === 'ubilag' ? (!l.bl && l.dkk < 0) : l.mk === kode)); }).sort(function(a, b){ return a.d.localeCompare(b.d) || a.i - b.i; });
  var linTab = '<div class="card pad0"><div class="ch"><span class="t">Linjerne</span><span class="s">' + ll.length + ' linjer · inkl. moms ' + nf(sum(ll, function(l){ return -l.dkk; })) + ' · moms ' + nf(sum(ll, function(l){ return l.mv; })) + '</span></div>'
    + '<div style="padding:0 16px 10px;display:flex;gap:8px;flex-wrap:wrap"><span class="seg">' + KV.map(function(n, i){ return '<button data-mkv="' + i + '" class="' + (kv === String(i) ? 'on' : '') + '">' + n + '</button>'; }).join('') + '<button data-mkv="alle" class="' + (kv === 'alle' ? 'on' : '') + '">Hele året</button></span>'
    + '<span class="seg">' + [['moms','Med momskode'],['I25','I25'],['REP','REP'],['IY25','IY25'],['ingen','Uden moms'],['ubilag','Uden bilag'],['alle','Alle']].map(function(b){ return '<button data-mkode="' + b[0] + '" class="' + (kode === b[0] ? 'on' : '') + '"' + (MKODE[b[0]] ? ' title="' + MKODE[b[0]] + '"' : '') + '>' + b[1] + '</button>'; }).join('') + '</span></div>'
    + '<div class="sc"><table>' + tr([th('Dato'), th('Tekst', 1), th('Konto', 1), th('Kode', 1), th('Inkl. moms'), th('Moms'), th('Uden moms'), th('Bilag', 1)])
    + ll.slice(0, lim).map(function(l){ var k = kontoAf(l); return tr(['<td>' + fd(l.d) + '</td>', tl(esc(l.t) + ' <span class="mono dim">' + esc(l.k) + '</span>'), tl('<span class="mono">' + k + '</span> ' + esc(knavn(k))), tl(l.mk ? '<span class="pill v" title="' + (MKODE[l.mk] || '') + '">' + l.mk + '</span>' : ''), td(-l.dkk), td(l.mv), td(-l.dkk - l.mv, 'b'), tl(l.bl ? esc(l.bl) : (l.dkk < 0 ? '<span class="pill a">mangler</span>' : ''))]); }).join('')
    + (ll.length ? '' : '<tr><td colspan="8" class="dim">Ingen linjer.</td></tr>') + '</table></div>'
    + (ll.length > lim ? '<div style="padding:12px 16px"><button class="btn" data-mmere="1">Vis flere (' + (ll.length - lim) + ')</button></div>' : '') + '</div>';
  return hero('Moms & bogføring · 2026', 'Momsen regnet i Panda, holdt op mod Martinsen.', calc([['Vores købsmoms · jan–sep', nf(v9)], ['Martinsen (konto 6903) · jan–sep', e9 == null ? '—' : nf(e9)], ['Forskel', e9 == null ? '—' : (v9 - e9 >= 0 ? '+ ' : '− ') + nf(Math.abs(v9 - e9)), 'st']]))
    + '<div class="gk">' + gk('Købsmoms til gode · 4. kvartal til dato', nf(koeb(3)), q[3].n + ' linjer') + gk('Løn og drift uden moms · året', nf(T.br - T.mv), 'inkl. moms ' + nf(T.br)) + gk('Moms trukket ud af driften', nf(T.mv), 'hele året') + gk('Linjer uden bilag', String(T.ub), 'af ' + T.n + ' linjer') + '</div>'
    + '<div class="grid">' + kvTab + ktTab + linTab + '</div>';
}
function sKurs(){
  if(!harKurs()) return hero('Valutakurs', 'Kurserne er ikke indlæst.', '');
  var K = kursOpg(), pc = function(k){ return (k * 100).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var nok0 = nbKurs('NOK','2025-12-31'), nok1 = nbKurs('NOK', K.slut), usd0 = nbKurs('USD','2025-12-31'), usd1 = nbKurs('USD', K.slut);
  var pkt = ['2026-01-31','2026-02-28','2026-03-31','2026-04-30','2026-05-31','2026-06-30','2026-07-31','2026-08-31','2026-09-30','2026-10-31'].filter(function(d){ return d < K.slut; }).concat([K.slut]);
  var ek = {}; D.epost.forEach(function(e){ if(+e.k >= 4470 && +e.k <= 4489) ek[e.k] = (ek[e.k] || 0) + e.b; });
  var eTot = sum(Object.keys(ek), function(k){ return ek[k]; }), eFolder = sum(D.epost.filter(function(e){ return +e.k >= 4470 && +e.k <= 4489 && /Folder|Kundeindbetaling/i.test(e.t); }), function(e){ return e.b; });
  var fort = function(n){ return (n >= 0 ? '+' : '−') + nf(Math.abs(n)); };
  var rk = function(r){ return '<div class="sc"><table>' + r.map(function(x, i){ return '<tr><td class="l">' + (i === r.length - 1 && x[0].charAt(0) === '=' ? '<b>' + x[0] + '</b>' : x[0]) + '</td><td><b>' + x[1] + '</b></td></tr>'; }).join('') + '</table></div>'; };
  return hero('Valutakurs · 1. jan – ' + fd(K.slut), fort(K.tot) + ' kr. i kurs' + (K.tot >= 0 ? 'gevinst' : 'tab') + '.',
      calc([['Norske kroner · kurs 31. dec → ' + fd(K.slut), pc(nok0) + ' → ' + pc(nok1)], ['Dollar · kurs 31. dec → ' + fd(K.slut), pc(usd0) + ' → ' + pc(usd1)], ['Stod på NOK-kontoen 1. januar', nf(D.primo['DB-NOK']) + ' NOK'], ['= Gevinst på alle valutakonti', fort(K.tot), 'st']]))
  + '<div class="grid">'
  + '<div class="card pad0"><div class="ch"><span class="t">Konto for konto</span><span class="s">Saldo i valuta fra kontoudtoget · Nationalbankens kurs</span></div><div class="sc"><table><tr><th class="l">Konto</th><th>Saldo 1. jan</th><th>Kurs</th><th>Bevægelser</th><th>Saldo ' + fd(K.slut) + '</th><th>Kurs</th><th>Gevinst/tab i kr.</th></tr>'
  + K.r.map(function(a){ return '<tr><td class="l"><b>' + a.navn + '</b><br><span class="dim mono">' + a.n + ' linjer</span></td><td>' + nf2(a.primo) + ' <span class="dim">' + a.v + '</span></td><td>' + pc(a.k0) + '</td><td class="' + (a.bev < 0 ? 'neg' : '') + '">' + nf2(a.bev) + '</td><td>' + nf2(a.ult) + ' <span class="dim">' + a.v + '</span></td><td>' + pc(a.k1) + '</td><td class="' + (a.g < 0 ? 'neg' : '') + '"><b>' + fort(a.g) + '</b></td></tr>'; }).join('')
  + '<tr style="background:var(--soft)"><td class="l"><b>I alt</b></td><td></td><td></td><td></td><td></td><td></td><td><b>' + fort(K.tot) + '</b></td></tr></table></div></div>'
  + '<div class="grid g2">'
  + '<div class="card pad0"><div class="ch"><span class="t">Udviklingen</span><span class="s">Gevinst fra 1. januar til datoen</span></div><div class="sc"><table><tr><th class="l">Til og med</th><th>NOK-kurs</th><th>USD-kurs</th><th>Saldo NOK-kontoen</th><th>Gevinst i alt</th></tr>'
  + pkt.map(function(d){ var o = kursOpg(d); return '<tr><td class="l">' + fd(d) + '</td><td>' + pc(nbKurs('NOK', d)) + '</td><td>' + pc(nbKurs('USD', d)) + '</td><td>' + nf(o.r[0].ult) + '</td><td class="' + (o.tot < 0 ? 'neg' : '') + '"><b>' + fort(o.tot) + '</b></td></tr>'; }).join('') + '</table></div></div>'
  + '<div class="card"><div class="ch"><span class="t">Sådan regner vi</span></div>'
  + rk([['Saldo ' + fd(K.slut) + ' × kursen den dag', 'det pengene er værd nu'], ['− Saldo 1. januar × kursen 31. december', 'det de var værd ved årets start'], ['− Hver ind- og udbetaling × kursen på dagen', 'det der er gået ind og ud'], ['= Kursgevinst eller -tab', 'resten']])
  + '<p class="note">Valutabeløbene er kontoudtogets egne. Kurserne er Nationalbankens (DKK pr. 100). Vekslinger og overførsler mellem egne konti er med som bevægelser på begge konti. DKK-kontiene og Mastercard har ingen kurs.</p></div>'
  + '</div>'
  + '<div class="card"><div class="ch"><span class="t">Hvorfor e-conomic viser et tab</span><span class="s">Bogført til ' + fd(D.epostTil) + '</span></div>'
  + rk([['Kurskonti 4475–4485 i e-conomic', nf(eTot) + ' i tab'], ['heraf ført pr. rejse eller kundebetaling', nf(eFolder)], ['Vores gevinst for samme periode', fort(kursOpg(D.epostTil).tot)]])
  + '<p class="note">De to tal måler ikke det samme. E-conomic har bogført forskellen mellem den kurs, en rejse er faktureret eller indkøbt til, og kursen på betalingsdagen — rejse for rejse. Saldoen på valutakontiene er ikke reguleret til dagens kurs; det sker normalt først ved årsafslutningen. Vores tal er netop den regulering: hvad pengene på kontiene er blevet mere værd, fordi kronen er faldet over for NOK og USD. E-conomics valutasaldi pr. 1. januar er desuden ikke lig kontoudtogene (se Afklaring).</p></div>'
  + '</div>';
}
function sLikv(){
  var ind = MON.map(function(){ return 0; }), lev = ind.slice(), dr = ind.slice(), ln = ind.slice(), an = ind.slice();
  D.bank.forEach(function(l){ var i = +l.d.slice(5,7)-1; if(l.kat === 'kunde') ind[i] += l.dkk; else if(l.kat === 'leverandoer') lev[i] += l.dkk; else if(l.kat === 'drift') dr[i] += l.dkk; else if(l.kat === 'loen') ln[i] += l.dkk; else if(l.kat !== 'intern') an[i] += l.dkk; });
  var net = MON.map(function(_, i){ return ind[i] + lev[i] + dr[i] + ln[i] + an[i]; }), aab = vpAabne();
  var val = ['DKK','NOK','USD','EUR','GBP'].map(function(v){ var a = D.bank.filter(function(l){ return l.v === v; }); return [v, sum(a.filter(function(l){ return l.b > 0; }), function(l){ return l.b; }), sum(a.filter(function(l){ return l.b < 0; }), function(l){ return l.b; })]; });
  return hero('Likviditet', 'Pengene ind og ud.', 'Efter bankdato. Overførsler mellem egne konti er ikke med.')
  + '<div class="grid">'
  + '<div class="card"><div class="ch"><span class="t">Pengestrøm ' + AAR + '</span><span class="s">DKK · ind over stregen, ud under</span></div>'
  + bars({ labels: MON.slice(0, 11), h: 240, aria: 'Pengestrøm pr. måned', series: [{ name: 'Kunder ind', color: 'var(--vio)', values: ind }, { name: 'Leverandører', color: 'var(--teal)', values: lev }, { name: 'Drift og løn', color: 'var(--amber)', values: MON.map(function(_, i){ return dr[i] + ln[i]; }) }, { name: 'Andet (udbytte, refusion, lån, skat)', color: '#9a96b3', values: an }] })
  + '<p class="note">November går til den 18. Netto for året til nu: ' + nf(sum(net, function(x){ return x; })) + ' kr. — heraf udbytte for 2025 på 996.062 kr. i juni.</p></div>'
  + '<div class="grid g2"><div class="card pad0"><div class="ch"><span class="t">Pr. valuta</span><span class="s">Bevægelser i kontoens valuta, inkl. veksling</span></div><div class="sc"><table><tr><th>Valuta</th><th>Ind</th><th>Ud</th><th>Netto</th></tr>'
  + val.map(function(v){ return '<tr><td><b>' + v[0] + '</b></td><td>' + nf(v[1]) + '</td><td class="neg">' + nf(v[2]) + '</td>' + td(v[1] + v[2]) + '</tr>'; }).join('') + '</table></div></div>'
  + '<div class="card"><div class="ch"><span class="t">Valutabehov fremad</span><span class="s">Ubetalte leverandørbetalinger</span></div>'
  + ['USD','EUR'].map(function(c){ var a = aab.filter(function(v){ return v.val === c; }), mx = sum(a, function(v){ return v.belob; });
      return ['2026-11','2026-12','2027-01','2027-02'].map(function(mm, j){ var s = sum(a.filter(function(v){ return j === 0 ? v.forfald.slice(0,7) <= mm : v.forfald.slice(0,7) === mm; }), function(v){ return v.belob; });
        return '<div style="display:grid;grid-template-columns:90px minmax(0,1fr) 100px;gap:10px;align-items:center;padding:5px 0;font-size:13px"><span>' + c + ' · ' + MON[+mm.slice(5)-1].toLowerCase() + '</span>' + hbar(s, mx, c === 'USD' ? 'var(--vio)' : 'var(--teal)') + '<span style="text-align:right;font-weight:600">' + nf(s) + '</span></div>'; }).join(''); }).join('<div style="height:8px"></div>')
  + '<p class="note">Revolut-kvoten (prøve til 16. dec: 2.250.000 kr. gratis veksling) og «bedste konto pr. regning» fra Liquidity-prototypen hører til her. Saldo pr. konto (primo + kontoudtog) står under Rapporter til revisor › Kontoudskrifter.</p></div></div>'
  + '</div>';
}

function sEjere(){
  /* R1135 (Wendie 24.12.2026): én række pr. udgift, grupperet pr. rejse. Teksten siger, hvad der er købt (bankteksten står under),
     og placeringen vælges på linjen: WP, RK, EP, Team, WP + EP 50 % eller WP + RK 50 %. Gemmes med det samme via vk_intern_placer.
     Afregningen øverst regnes i tre modeller for Emilies udgifter (A/B/C), indtil Wendie har valgt. */
  var I = intern(), per = '1. jan – ' + fd(I.sidste), bl = {}; D.bank.forEach(function(l){ bl[l.i] = l; });
  S.ibgv = S.ibgv || 'tur'; S.ibmod = 'A'; /* Wendie 25.12.2026: modelvalget er fjernet — fordelingen styres linje for linje */ S.ibf = S.ibf || 'alle'; S.ibq = S.ibq || ''; S.ibaab = S.ibaab || {};
  /* udgifterne: én post pr. banklinje */
  var P = {}, ND = {}; (D.vbp || []).forEach(function(x){ var k = x.i + ':' + (x.d || 0); if(x.d) ND[x.i] = Math.max(ND[x.i] || 0, x.d); var p = P[k] || (P[k] = { i: x.i, del: x.d || 0, k: k, r: [], b: 0, art: '', tur: '' }); p.r.push(x); p.b += x.b; if(x.art) p.art = x.art; if(x.tur) p.tur = x.tur; });
  var poster = Object.keys(P).map(function(k){ var p = P[k], ps = p.r.map(function(x){ return x.person; }).sort().join('+');
    p.plac = { WEN: 'WP', RAS: 'RK', EMI: 'EP', TEAM: 'TEAM', 'EMI+WEN': 'WE50', 'RAS+WEN': 'WR50', 'TEAM+WEN': 'WT50', 'RAS+TEAM': 'RT50' }[ps] || 'ANDET';
    if(/50$/.test(p.plac) && p.r.some(function(x){ return Math.abs(+x.andel - .5) > .01; })) p.plac = 'ANDET';
    return p; });
  I.mangler.forEach(function(l){ if(!P[l.i + ':0']) poster.push({ i: l.i, del: 0, k: l.i + ':0', r: [], b: -l.dkk, art: '', tur: '', plac: '' }); });
  D.bank.forEach(function(l){ if(l.p === 'DRIFT' && !P[l.i + ':0'] && String(l.d).slice(0, 4) == AAR) poster.push({ i: l.i, del: 0, k: l.i + ':0', r: [], b: -l.dkk, art: '', tur: '', plac: 'DRIFT' }); });
  poster.forEach(function(p){ p.nd = ND[p.i] || 0; });
  poster.forEach(function(p){ var l = bl[p.i] || {}; p.d = l.d || ''; p.bt = String(l.t || '').replace(/^DBT\.\s*/, ''); p.val = l.v && l.v !== 'DKK' ? nf2(Math.abs(l.b)) + ' ' + l.v : '';
    p.navn = p.art || p.bt; p.gr = p.plac === 'DRIFT' ? 'Driftsudgifter (firmaets)' : !p.plac ? 'Ikke placeret endnu' : S.ibgv === 'md' ? (['Januar','Februar','Marts','April','Maj','Juni','Juli','August','September','Oktober','November','December'][+String(p.d).slice(5, 7) - 1] || 'Uden dato') : (p.tur || 'Uden rejse'); });
  /* afregning */
  var W = I.P.WEN.sum, R = I.P.RAS.sum, Ewe = sum((D.vbp || []).filter(function(x){ return x.person === 'EMI' && /Emilie/.test(x.gruppe) && /Wendie/.test(x.gruppe); }), function(x){ return x.b; }), Eeg = I.P.EMI.sum - Ewe;
  var MOD = { A: { t: 'Emilie er firmaets', s: 'Alle Emilies udgifter er firmaets, ligesom Team. De tæller ikke med i balancen.', w: W },
    B: { t: 'Emilie tæller på Wendie', s: 'Alt, hvad Emilie har brugt, lægges oven i Wendies.', w: W + Eeg + Ewe },
    C: { t: 'Kun det fælles tæller på Wendie', s: 'Emilies egne udgifter er firmaets. De fælles udgifter for Wendie og Emilie lægges helt på Wendie.', w: W + Ewe } };
  Object.keys(MOD).forEach(function(k){ MOD[k].a = (R - MOD[k].w) / 2; });
  var M = MOD[S.ibmod], retn = M.a >= 0 ? 'Rasmus betaler Wendie' : 'Wendie betaler Rasmus';
  var FV = { WP: '#6C4FE0', RK: '#1B9AAA', EP: '#C77D0A', TEAM: '#7A6A9E', WE50: 'linear-gradient(90deg,#6C4FE0 50%,#C77D0A 50%)', WR50: 'linear-gradient(90deg,#6C4FE0 50%,#1B9AAA 50%)', WT50: 'linear-gradient(90deg,#6C4FE0 50%,#7A6A9E 50%)', RT50: 'linear-gradient(90deg,#1B9AAA 50%,#7A6A9E 50%)', ANDET: '#b3afc8', DRIFT: '#8a94a6', '': '#c9304a' };
  var PL = [['WP','WP · Wendie'],['RK','RK · Rasmus'],['EP','EP · Emilie'],['TEAM','Team'],['WE50','WP + EP · 50 %'],['WR50','WP + RK · 50 %'],['WT50','WP + Team · 50 %'],['RT50','RK + Team · 50 %'],['DRIFT','Drift · firmaets']];
  var PLK = { WP: 'WP', RK: 'RK', EP: 'EP', TEAM: 'Team', WE50: 'WP+EP', WR50: 'WP+RK', WT50: 'WP+Team', RT50: 'RK+Team', ANDET: 'Andet', DRIFT: 'Drift', '': '?' };
  /* filter og søgning */
  var q = S.ibq.trim().toLowerCase(), vis = poster.filter(function(p){
    if(S.ibf !== 'alle' && (S.ibf === 'mangler' ? p.plac !== '' : p.plac !== S.ibf)) return false;
    return !q || (p.navn + ' ' + p.bt + ' ' + p.tur + ' ' + nf(p.b) + ' ' + p.val).toLowerCase().indexOf(q) >= 0; });
  var G = {}; vis.forEach(function(p){ (G[p.gr] = G[p.gr] || []).push(p); });
  var gn = Object.keys(G).map(function(n){ var a = G[n].sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.i - y.i; }); return { n: n, l: a, fra: a[0].d, til: a[a.length - 1].d, b: sum(a, function(p){ return p.b; }) }; })
    .map(function(g){ var n = g.n.toLowerCase(), y = n.match(/20\d\d/), m = n.match(/(^|[^a-zæøå])(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)/), D3 = g.n === 'Driftsudgifter (firmaets)';
      g.rejse = !!y && !D3; g.k = g.n === 'Ikke placeret endnu' ? '0' : S.ibgv === 'md' && !D3 ? '4' + String(g.fra).slice(5, 7) : g.rejse ? '1' + y[0] + '-' + (m ? ('0' + (['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'].indexOf(m[2]) + 1)).slice(-2) : String(g.fra).slice(5, 7)) + '-' + g.fra : D3 ? (S.ibgv === 'md' ? '9' : '3') : '2' + n; return g; })
    .sort(function(x, y){ return x.k < y.k ? -1 : x.k > y.k ? 1 : 0; });
  var auto = !!q || S.ibf !== 'alle';
  var turListe = Array.from(new Set(poster.map(function(p){ return p.tur; }).filter(Boolean))).sort(function(a, b){ return a.localeCompare(b, 'da'); });
  var antM = poster.filter(function(p){ return !p.plac; }).length, antA = poster.filter(function(p){ return p.plac === 'ANDET'; }).length;
  var tael = function(f){ return poster.filter(function(p){ return f === 'alle' || (f === 'mangler' ? !p.plac : p.plac === f); }).length; };
  var chips = function(a){ var s = {}; a.forEach(function(p){ p.r.forEach(function(x){ s[x.person] = (s[x.person] || 0) + x.b; }); });
    return ['WEN','RAS','EMI','TEAM'].filter(function(k){ return Math.abs(s[k] || 0) >= 0.5; }).map(function(k){ return '<span class="ibc"><i style="background:' + FV[{ WEN: 'WP', RAS: 'RK', EMI: 'EP', TEAM: 'TEAM' }[k]] + '"></i>' + { WEN: 'WP', RAS: 'RK', EMI: 'EP', TEAM: 'Team' }[k] + ' <b>' + nf(s[k]) + '</b></span>'; }).join(''); };
  S.ibdu = S.ibdu || {};
  var delEditor = function(p){ var l = bl[p.i] || {}, bank = -(l.dkk || 0), kurs = l.v && l.v !== 'DKK' && l.b ? Math.abs(l.dkk / l.b) : 0, u = S.ibdu[p.i] || [];
    var sm = sum(u, function(x){ return +x.beloeb || 0; }), rest = Math.round((bank - sm) * 100) / 100;
    return '<div class="ibded"><div class="ibdh"><b>Del banklinje ' + p.i + ' op</b><span class="dim">' + esc(p.bt.slice(0, 70)) + ' · i alt ' + nf2(bank) + ' kr.' + (kurs ? ' (' + nf2(Math.abs(l.b)) + ' ' + l.v + ', kurs ' + (kurs * 100).toFixed(2).replace('.', ',') + ')' : '') + '</span></div>'
      + u.map(function(x, j){ return '<div class="ibdr"><span class="ibdn">' + (j + 1) + '</span>'
        + '<input class="ibin" data-ibdf="' + j + ':tekst" value="' + esc(x.tekst || '') + '" placeholder="Hvad er købt (fx hotel, datoer, hvem)">'
        + '<input class="ibin ibtu" data-ibdf="' + j + ':tur" list="ibturl" value="' + esc(x.tur || '') + '" placeholder="Rejse / område">'
        + '<select class="ibsel" style="padding-left:8px" data-ibdf="' + j + ':plac">' + PL.filter(function(o){ return o[0] !== 'DRIFT'; }).map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === x.plac ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
        + (kurs ? '<input class="ibin ibnum" data-ibdf="' + j + ':val" value="' + (x.val != null && x.val !== '' ? String(x.val).replace('.', ',') : '') + '" placeholder="' + l.v + '" title="Beløb i ' + l.v + ' — omregnes med bankens kurs">' : '<span></span>')
        + '<input class="ibin ibnum" data-ibdf="' + j + ':beloeb" value="' + (x.beloeb !== '' && x.beloeb != null ? nf2(+x.beloeb) : '') + '" placeholder="kr.">'
        + '<span class="ibdb"><button class="btn l" data-ibdrest="' + j + '" title="Læg resten af beløbet her">Rest</button><button class="btn l" data-ibdrm="' + j + '" title="Fjern delen">✕</button></span></div>'; }).join('')
      + '<div class="ibdf"><button class="btn l" data-ibdadd="' + p.i + '">+ Tilføj del</button><span class="' + (Math.abs(rest) < 0.05 ? 'good' : 'bad') + '">' + (Math.abs(rest) < 0.05 ? 'Delene går op med banklinjen' : 'Mangler at fordele ' + nf2(rest) + ' kr.') + '</span>'
      + '<span style="margin-left:auto;display:flex;gap:8px"><button class="btn l" data-ibdclose="' + p.i + '">Annullér</button><button class="btn" data-ibdsave="' + p.i + '"' + (Math.abs(rest) < 0.05 ? '' : ' disabled') + '>Gem opdeling</button></span></div></div>'; };
  /* hele bankbetalingen bag en delpost: alle dele med rejse, placering og beløb */
  var delOversigt = function(p){ var l = bl[p.i] || {}, bank = -(l.dkk || 0), dele = poster.filter(function(q){ return q.i === p.i; }).sort(function(a, b){ return a.del - b.del; }), sm = sum(dele, function(q){ return q.b; });
    return '<div class="ibded ibov"><div class="ibovh"><div><b>Én bankbetaling, delt i ' + dele.length + (dele.length === 1 ? ' del' : ' dele') + '</b><span class="dim">' + fd(p.d) + ' · ' + esc(p.bt.slice(0, 90)) + ' · linje ' + p.i + '</span></div>'
      + '<div class="ibovb"><b>' + nf2(bank) + ' kr.</b>' + (p.val ? '<span class="dim">' + esc(p.val) + '</span>' : '') + '</div></div>'
      + '<div class="ibovr ibovhd"><span>Del</span><span>Hvad er købt</span><span>Rejse</span><span>Placering</span><span style="text-align:right">Kr.</span></div>'
      + dele.map(function(q){ return '<div class="ibovr' + (q.k === p.k ? ' ibovnu' : '') + '"><span class="ibdn">' + q.del + '</span><span>' + esc(q.navn) + (q.k === p.k ? ' <span class="ibdtag">denne linje</span>' : '') + '</span><span class="dim">' + esc(q.tur || '') + '</span>'
          + '<span class="ibc" style="justify-self:start"><i style="background:' + (FV[q.plac] || '#b3afc8') + '"></i>' + (PLK[q.plac] || q.plac) + '</span><span style="text-align:right"><b>' + nf2(q.b) + '</b></span></div>'; }).join('')
      + '<div class="ibdf"><span class="' + (Math.abs(sm - bank) < 0.05 ? 'good' : 'bad') + '">' + (Math.abs(sm - bank) < 0.05 ? 'Delene giver tilsammen hele betalingen' : 'Delene giver ' + nf2(sm) + ' kr. — resten af betalingen (' + nf2(bank - sm) + ' kr.) hører ikke til det interne') + '</span>'
      + (l.kat !== 'leverandoer' ? '<span style="margin-left:auto"><button class="btn l" data-ibdel="' + p.i + '" data-ibdk="' + p.k + '">Ret opdelingen</button></span>' : '') + '</div></div>'; };
  var raekke = function(p){ var ubek = !p.plac, key = p.i + (p.del ? ':' + p.del : ''), l = bl[p.i] || {};
    return '<div class="ibr' + (ubek ? ' ibny' : '') + (p.del ? ' ibdelr' : '') + '"><span class="ibd">' + fd(p.d) + '</span>'
      + '<span class="ibt"><input class="ibin" data-ibart="' + key + '" value="' + esc(p.plac ? p.navn : p.art) + '" placeholder="' + esc(p.bt.slice(0, 60)) + '" aria-label="Hvad er købt" title="Ret teksten, så den siger, hvad der er købt">'
      + (p.del
        ? '<small class="ibsm"><span class="ibdtag">Del ' + p.del + ' af ' + p.nd + '</span><span class="ibsmt">af én betaling på ' + nf2(-(l.dkk || 0)) + ' kr.</span><a class="ibdlink" data-ibvis="' + p.k + '">' + (S.ibvis === p.k ? 'Skjul betalingen ▾' : 'Vis hele betalingen ▸') + '</a></small>'
        : '<small class="ibsm"><span class="ibsmt">' + esc(p.bt.slice(0, 80)) + (p.val ? ' · ' + esc(p.val) : '') + ' · linje ' + p.i + (ubek && l.uk ? ' · <b>Uafklaret:</b> ' + esc(l.uk) : '') + '</span>' + (p.plac !== 'DRIFT' && l.kat !== 'leverandoer' ? '<a class="ibdlink" data-ibdel="' + p.i + '" data-ibdk="' + p.k + '">Del op</a>' : '') + '</small>') + '</span>'
      + '<input class="ibin ibtu" data-ibtur="' + key + '" list="ibturl" value="' + esc(p.tur) + '" placeholder="Rejse / område" aria-label="Rejse">'
      + '<span class="ibsw" style="--c:' + FV[p.plac] + '"><select class="ibsel" data-ibplac="' + key + '" aria-label="Placering">'
      + (ubek ? '<option value="" selected>Vælg …</option>' : '') + (p.plac === 'ANDET' ? '<option value="ANDET" selected>Anden fordeling</option>' : '')
      + PL.filter(function(o){ return !(p.del && o[0] === 'DRIFT'); }).map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === p.plac ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></span>'
      + '<span class="ibb"><b>' + nf2(p.b) + '</b>' + (/50$/.test(p.plac) ? '<small>½ = ' + nf2(p.b / 2) + '</small>' : '') + '</span></div>'
      + (S.ibvis === p.k && S.ibdk !== p.k ? delOversigt(p) : '') + (S.ibdk === p.k ? delEditor(p) : ''); };
  var tile = function(k, n, v, s){ return '<div class="ibtile" data-ibtp="' + ({ WP: 'WEN', RK: 'RAS', EP: 'EMI', TEAM: 'TEAM' }[k]) + '" title="Se alle linjer for ' + n + '"><div class="ibtk"><i style="background:' + FV[k] + '">' + PLK[k] + '</i>' + n + '</div><div class="ibtv">' + nf(v) + '</div><div class="dim" style="font-size:12px">' + s + '</div><div class="ibtl">Se rejser og linjer ↓</div></div>'; };
  /* løbende balance pr. måned for alle fire (Wendie 24.12.2026) */
  S.ibgraf = S.ibgraf || 'akk';
  var mN = Math.max(1, +String(I.sidste || T0).slice(5, 7)), mm = {}; ['WEN','RAS','EMI','TEAM'].forEach(function(k){ mm[k] = new Array(mN).fill(0); }); var ewm = new Array(mN).fill(0);
  (D.vbp || []).forEach(function(x){ var l = bl[x.i]; if(!l || !l.d || String(l.d).slice(0, 4) != AAR || !mm[x.person]) return; var m = Math.min(mN, +l.d.slice(5, 7)) - 1; mm[x.person][m] += x.b; if(x.person === 'EMI' && /Wendie/.test(x.gruppe)) ewm[m] += x.b; });
  var akk = function(a){ var t = 0; return a.map(function(v){ return t += v; }); };
  var ser = [['WEN','Wendie','#6C4FE0'],['RAS','Rasmus','#1B9AAA'],['EMI','Emilie','#C77D0A'],['TEAM','Team','#7A6A9E']].map(function(z){ return { name: z[1], color: z[2], values: S.ibgraf === 'akk' ? akk(mm[z[0]]) : mm[z[0]] }; });
  /* måned for måned pr. person (Wendie 25.12.2026) */
  S.ibmp = 'ALLE'; S.ibpv = S.ibpv || 'tur'; S.ibmo = S.ibmo || {};
  var MNAVN = ['Januar','Februar','Marts','April','Maj','Juni','Juli','August','September','Oktober','November','December'];
  var PK = { WEN: ['WP','Wendie'], RAS: ['RK','Rasmus'], EMI: ['EP','Emilie'], TEAM: ['TEAM','Team'] };
  var mdR = (D.vbp || []).map(function(x){ var l = bl[x.i]; if(!l || !l.d || String(l.d).slice(0, 4) != AAR) return null; return { x: x, l: l, m: +l.d.slice(5, 7) - 1, p: P[x.i + ':' + (x.d || 0)] }; }).filter(Boolean);
  var mdKort;
  if(S.ibpv === 'tabel'){
    var tot = { WEN: 0, RAS: 0, EMI: 0, TEAM: 0 };
    var rk = MNAVN.slice(0, mN).map(function(nv, m){ var v = { WEN: 0, RAS: 0, EMI: 0, TEAM: 0 }; mdR.forEach(function(r){ if(r.m === m && v[r.x.person] != null) v[r.x.person] += r.x.b; });
      Object.keys(v).forEach(function(k){ tot[k] += v[k]; });
      var ka = 'ALLE' + m, aab = !!S.ibmo[ka], set = {}, ps = [];
      mdR.forEach(function(r){ if(r.m === m && r.p && !set[r.p.k]){ set[r.p.k] = 1; ps.push(r); } });
      ps.sort(function(a, b){ return a.l.d < b.l.d ? -1 : a.l.d > b.l.d ? 1 : a.x.i - b.x.i; });
      return '<tr class="ibmrow" data-ibmo="' + ka + '"><td><span class="ibch">' + (aab ? '▾' : '▸') + '</span> ' + nv + ' <span class="dim" style="font-size:12px">' + ps.length + ' udgifter</span></td>' + ['WEN','RAS','EMI','TEAM'].map(function(k){ return '<td class="n">' + (Math.abs(v[k]) >= .5 ? nf(v[k]) : '<span class="dim">–</span>') + '</td>'; }).join('') + '<td class="n"><b>' + nf(v.WEN + v.RAS + v.EMI + v.TEAM) + '</b></td></tr>'
        + (aab ? '<tr class="ibmdet"><td colspan="6"><div class="ibl">' + (ps.length ? ps.map(function(r){ var c = r.p.plac;
            return '<div class="ibr ibrm"><span class="ibd">' + fd(r.l.d) + '</span><span class="ibt"><b style="font-weight:500">' + esc(r.p.navn || '') + '</b><small>' + esc(r.p.bt || '').slice(0, 80) + ' · linje ' + r.p.i + '</small></span><span class="dim" style="font-size:12.5px">' + esc(r.p.tur || '') + '</span>'
              + '<span class="ibc" style="justify-self:start"><i style="background:' + (FV[c] || '#b3afc8') + '"></i>' + (PLK[c] || c) + '</span><span class="ibb"><b>' + nf2(r.p.b) + '</b>' + (/50$/.test(c) ? '<small>½ = ' + nf2(r.p.b / 2) + '</small>' : '') + '</span></div>'; }).join('') : '<p class="note">Ingen udgifter denne måned.</p>') + '</div></td></tr>' : ''); }).join('');
    mdKort = '<div class="ibmtab"><table><thead><tr><th>Måned</th><th class="n">WP · Wendie</th><th class="n">RK · Rasmus</th><th class="n">EP · Emilie</th><th class="n">Team</th><th class="n">I alt</th></tr></thead><tbody>' + rk
      + '</tbody><tfoot><tr><td>I alt</td>' + ['WEN','RAS','EMI','TEAM'].map(function(k){ return '<td class="n">' + nf(tot[k]) + '</td>'; }).join('') + '<td class="n">' + nf(tot.WEN + tot.RAS + tot.EMI + tot.TEAM) + '</td></tr></tfoot></table></div>'
      + '<p class="note" style="margin-top:8px">Klik på en måned for at se alle linjerne. Her vises hele beløbet pr. udgift og hvordan den er placeret. Vælg «Rejser og kategorier» eller «Måned for måned» ovenfor for at se hver person for sig.</p>';
  } else {
    /* Wendie 25.12.2026: hver person i sin egen boks side om side — rejser/kategorier eller måneder under hver, kan foldes ud */
    var foerst = {}; mdR.forEach(function(r){ var t = r.x.tur || 'Uden rejse'; if(!foerst[t] || r.l.d < foerst[t]) foerst[t] = r.l.d; });
    Object.keys(foerst).forEach(function(t){ var y = t.match(/20\d\d/), m = t.toLowerCase().match(/(^|[^a-zæøå])(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)/);
      if(y && m) foerst[t] = y[0] + '-' + ('0' + (['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'].indexOf(m[2]) + 1)).slice(-2) + '-00'; });
    mdKort = '<div class="ibpk">' + ['WEN','RAS','EMI','TEAM'].map(function(pk){
      var me = mdR.filter(function(r){ return r.x.person === pk; }), G = {}, tot1 = sum(me, function(r){ return r.x.b; });
      me.forEach(function(r){ var k = S.ibpv === 'md' ? String(r.m) : (r.x.tur || 'Uden rejse'); (G[k] = G[k] || []).push(r); });
      var keys = Object.keys(G).sort(S.ibpv === 'md' ? function(x, y){ return +x - +y; } : function(x, y){ var rx = /20\d\d/.test(x), ry = /20\d\d/.test(y);
        return rx !== ry ? (rx ? -1 : 1) : rx ? (foerst[x] < foerst[y] ? -1 : foerst[x] > foerst[y] ? 1 : 0) : x.localeCompare(y, 'da'); });
      var farve = FV[PK[pk][0]], sidsteRejse = null;
      var lukket = !!S.ibmo['PBL:' + pk];
      return '<div class="ibpb"><button class="ibph" data-ibmo="PBL:' + pk + '" aria-expanded="' + !lukket + '"><span class="ibch">' + (lukket ? '▸' : '▾') + '</span><span class="ibtk"><i style="background:' + farve + '">' + PLK[PK[pk][0]] + '</i>' + PK[pk][1] + '</span><span class="dim" style="font-size:12.5px">' + me.length + ' udgifter · ' + keys.length + (S.ibpv === 'md' ? ' måneder' : ' rejser og kategorier') + '</span><b>' + nf(tot1) + '</b></button>'
        + (lukket ? '' : keys.length ? keys.map(function(k){ var a = G[k].slice().sort(function(p1, p2){ return p1.l.d < p2.l.d ? -1 : p1.l.d > p2.l.d ? 1 : p1.x.i - p2.x.i; }), ok = 'P:' + pk + ':' + S.ibpv + ':' + k, aab = !!S.ibmo[ok];
            var erRejse = S.ibpv === 'tur' && /20\d\d/.test(k), ov = '';
            if(S.ibpv === 'tur' && sidsteRejse !== erRejse){ ov = '<div class="ibpo">' + (erRejse ? 'Rejser' : 'Øvrigt') + '</div>'; sidsteRejse = erRejse; }
            return ov + '<div class="ibpg"><button class="ibpgh" data-ibmo="' + esc(ok) + '" aria-expanded="' + aab + '"><span class="ibch">' + (aab ? '▾' : '▸') + '</span><span class="ibpn">' + esc(S.ibpv === 'md' ? MNAVN[+k] : k) + '</span><span class="dim" style="font-size:12.5px">' + a.length + (a.length === 1 ? ' udgift' : ' udgifter') + '</span><b>' + nf(sum(a, function(r){ return r.x.b; })) + '</b></button>'
              + (aab ? '<div class="ibpl">' + a.map(function(r){ var c = r.p ? r.p.plac : '', halv = /50$/.test(c);
                  return '<div class="ibr ibrm"><span class="ibd">' + fd(r.l.d) + '</span><span class="ibt"><b style="font-weight:500">' + esc((r.p && r.p.navn) || r.x.art || '') + '</b><small>' + esc((r.p && r.p.bt) || '').slice(0, 80) + ' · linje ' + r.x.i + '</small></span><span class="dim" style="font-size:12.5px">' + esc(S.ibpv === 'md' ? (r.x.tur || '') : '') + '</span>'
                    + '<span class="ibc" style="justify-self:start"><i style="background:' + (FV[c] || '#b3afc8') + '"></i>' + (PLK[c] || c) + (halv ? ' · ½ af ' + nf2(r.p.b) : '') + '</span><span class="ibb"><b>' + nf2(r.x.b) + '</b></span></div>'; }).join('') + '</div>' : '') + '</div>'; }).join('')
          : '<p class="note">Ingen udgifter.</p>') + '</div>'; }).join('') + '</div>'
      + '<p class="note" style="margin-top:10px">Klik på en person eller en ' + (S.ibpv === 'md' ? 'måned' : 'rejse eller kategori') + ' for at folde ind og ud. Beløbene er hver persons andel. Placeringen ændres i listen længere nede.</p>';
  }
  var mdHtml = '<div class="card" id="ibmd"><div class="ch"><span class="t">Hver for sig</span><span class="s">Hvad hver af os har brugt — pr. rejse og kategori eller måned for måned</span><span class="r"><span class="seg">'
    + [['tur','Rejser og kategorier'],['md','Måned for måned'],['tabel','Tabel · alle fire']].map(function(b){ return '<button data-ibpv="' + b[0] + '" class="' + (S.ibpv === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</span></span></div>' + mdKort + '</div>';
  var grafKort = '<div class="card"><div class="ch"><span class="t">Løbende balance mellem os fire</span><span class="s">' + (S.ibgraf === 'akk' ? 'Samlet brugt til og med hver måned' : 'Brugt i hver måned') + ' · tusinde kr.</span><span class="r"><span class="seg">'
    + [['akk','Samlet'],['md','Pr. måned']].map(function(b){ return '<button data-ibgraf="' + b[0] + '" class="' + (S.ibgraf === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</span></span></div>'
    + (S.ibgraf === 'akk' ? linjer({ labels: MON.slice(0, mN), series: ser, h: 300, aria: 'Samlet forbrug pr. person over året' }) : bars({ labels: MON.slice(0, mN), series: ser, mode: 'gruppe', h: 280, tal: false, aria: 'Forbrug pr. person pr. måned' }))
    + '<div class="ibafr"><b>Pr. i dag</b> har Rasmus brugt ' + nf(Math.abs(R - M.w)) + ' kr. ' + (R >= M.w ? 'mere' : 'mindre') + ' end Wendie' + '. For at gå lige op betaler ' + (M.a >= 0 ? 'Rasmus Wendie' : 'Wendie Rasmus') + ' <b>' + nf(Math.abs(M.a)) + ' kr.</b> Team og drift tæller ikke med.</div></div>';
  var mel = D.bank.filter(function(l){ return l.kat === 'mellemregning' || /6860/.test(l.gl || ''); }), udb = D.bank.filter(function(l){ return l.kat === 'udbytte'; });
  return hero('Interne balancer · kun ejere', 'Hvad har hver af os brugt — og hvem skylder hvem.', 'Alle studieture og køb ' + per + ', én linje pr. udgift og samlet pr. rejse. Vælg placeringen på linjen, så regnes balancen om med det samme.')
  + '<div class="grid">'
  /* personerne */
  + '<div class="ibtiles">' + tile('WP', 'Wendie', W, I.P.WEN.n + ' poster · med Emilie ' + nf(W + Eeg + Ewe))
  + tile('RK', 'Rasmus', R, I.P.RAS.n + ' poster')
  + tile('EP', 'Emilie', Eeg + Ewe, 'egne ' + nf(Eeg) + ' · halvdel af fælles ' + nf(Ewe))
  + tile('TEAM', 'Team', I.P.TEAM.sum, I.P.TEAM.n + ' poster · firmaets') + '</div>'
  + grafKort
  + mdHtml
  /* værktøjslinjen */
  + '<div class="ibbar"><input class="f" id="ibq" placeholder="Søg i tekst, rejse eller beløb" value="' + esc(S.ibq) + '" style="flex:1;min-width:200px">'
  + '<span class="seg">' + [['alle','Alle'],['WP','WP'],['RK','RK'],['EP','EP'],['TEAM','Team'],['WE50','WP+EP'],['WR50','WP+RK'],['WT50','WP+Team'],['RT50','RK+Team']].concat(antM ? [['mangler','Ikke placeret']] : []).map(function(b){ var n = tael(b[0]); return '<button data-ibf="' + b[0] + '" class="' + (S.ibf === b[0] ? 'on' : '') + '">' + b[1] + ' <span class="dim">' + n + '</span></button>'; }).join('') + '</span>'
  + '<span class="seg" title="Vælg, hvordan udgifterne grupperes">' + [['tur','Pr. rejse og kategori'],['md','Pr. måned']].map(function(b){ return '<button data-ibgv="' + b[0] + '" class="' + (S.ibgv === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</span>'
  + '<button class="btn l" data-iballe="' + (gn.every(function(g){ return S.ibaab[g.n]; }) ? '0' : '1') + '">' + (gn.every(function(g){ return S.ibaab[g.n]; }) ? 'Luk alle' : 'Åbn alle') + '</button></div>'
  + '<datalist id="ibturl">' + turListe.map(function(t){ return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>'
  /* rejserne */
  + (gn.length ? gn.map(function(g, gi){ var aab = auto || S.ibaab[g.n] || g.n === 'Ikke placeret endnu', fg = gn[gi - 1], ov = '';
      if(g.k[0] !== (fg ? fg.k[0] : '')) ov = { '1': '<div class="ibsek">Rejser · i den rækkefølge, de fandt sted</div>', '2': '<div class="ibsek">Diverse · abonnementer, udstyr, udlæg og andet</div>', '3': '<div class="ibsek">Drift · firmaets udgifter, ikke en person</div>', '4': '<div class="ibsek">Måned for måned · efter betalingsdato</div>', '9': '<div class="ibsek">Drift · firmaets udgifter, ikke en person</div>' }[g.k[0]] || '';
      return ov + '<div class="ibtur' + (g.n === 'Ikke placeret endnu' ? ' ibwarn' : '') + '"><button class="ibh" data-ibtg="' + esc(g.n) + '" aria-expanded="' + aab + '"><span class="ibch">' + (aab ? '▾' : '▸') + '</span>'
        + '<span class="ibn"><b>' + esc(g.n) + '</b><small>' + g.l.length + ' udgifter · ' + (g.fra === g.til ? fd(g.fra) : fd(g.fra) + ' – ' + fd(g.til)) + '</small></span>'
        + '<span class="ibcs">' + chips(g.l) + '</span><span class="ibsum">' + nf(g.b) + '</span></button>'
        + (aab ? '<div class="ibl"><div class="ibr ibhd"><span>Dato</span><span>Hvad er købt</span><span>Rejse</span><span>Placering</span><span style="text-align:right">Kr.</span></div>' + g.l.map(raekke).join('') + '</div>' : '') + '</div>'; }).join('')
    : '<div class="card"><p class="note">Ingen udgifter passer på søgningen.</p></div>')
  + (antA ? '<p class="note">' + antA + ' udgifter har en anden fordeling end de seks valg (fx en tredeling). Vælg en placering for at rette dem.</p>' : '')
  /* mellemregning og udbytte */
  + '<div class="grid"><div class="card"><div class="ch"><span class="t">Udbytte for 2025</span><span class="s">Udbetalt 29. juni</span></div>'
  + udb.map(function(l){ return '<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--line);font-size:13px"><span>' + esc(l.t.slice(0, 54)) + '</span><b>' + nf2(-l.dkk) + '</b></div>'; }).join('')
  + '<div style="display:flex;justify-content:space-between;padding:9px 0 0;border-top:1px solid #dcd8ea;font-size:13px"><span>Wendie ' + nf2(I.udb.WEN) + ' · Rasmus ' + nf2(I.udb.RAS) + '</span><b>Forskel ' + nf2(I.udb.RAS - I.udb.WEN) + '</b></div></div>'
  + '</div>'
  + '</div>';
}

function sAfk(){
  var l = D.afk.filter(function(a){ return S.afk === 'alle' || a.status === S.afk; }), typer = Array.from(new Set(l.map(function(a){ return a.type; })));
  var ant = function(s){ return D.afk.filter(function(a){ return a.status === s; }).length; };
  return hero('Afklaring', (ant('aaben') + D.rejser.filter(saer).length) + ' punkter venter på et svar.', 'Skriv, hvordan punktet blev afklaret — så lukkes det.')
  + '<div class="grid"><div><span class="seg" style="background:rgba(255,255,255,.75)">' + [['aaben','Åbne ' + ant('aaben')],['lukket','Lukkede ' + ant('lukket')],['alle','Alle']].map(function(b){ return '<button data-afk="' + b[0] + '" class="' + (S.afk === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</span></div>'
  + (S.afk !== 'lukket' ? (function(){ var sr = D.rejser.filter(saer); return '<div class="card pad0"><div class="ch"><span class="t">Rejser, hvor tallene skal tjekkes</span><span class="c">' + sr.length + '</span><span class="s">Negativ omkostning, negativt dækningsbidrag eller over 50 % — tjek omsætning og leverandørbetalinger</span></div><div class="sc"><table><tr><th>Rejse</th><th class="l">Afrejse</th><th>Omsætning</th><th>Betalt (bank)</th><th>Udestående</th><th>Omkostning</th><th>Dækningsbidrag</th><th>%</th></tr>'
      + sr.map(function(x){ return '<tr class="klik" data-rejse="' + x.ref_no + '"><td><b>' + esc(x.navn || '—') + '</b> <span class="mono dim">' + x.ref_no + '</span></td><td class="l">' + fd(x.afrejse) + '</td>' + td(+x.omsaetning_dkk) + td(+x.betalt_bank_dkk) + td(+x.udestaaende_dkk) + td(+x.omkostning_dkk) + td(+x.db_dkk) + '<td>' + (+x.omsaetning_dkk ? '<span class="pill a">' + (x.db_dkk / x.omsaetning_dkk * 100).toFixed(0) + ' %</span>' : '—') + '</td></tr>'; }).join('') + '</table></div></div>'; })() : '')
  + typer.map(function(t){ var a = l.filter(function(x){ return x.type === t; });
      return '<div class="card"><div class="ch"><span class="t">' + esc(t) + '</span><span class="c">' + a.length + '</span>' + (a.some(function(x){ return x.dolphin_dkk != null; }) ? '<span class="s">Dolphin ' + nf(sum(a, function(x){ return x.dolphin_dkk; })) + ' kr.</span>' : '') + '</div>'
      + a.map(function(x){ return '<div class="row" style="align-items:start"><span class="ic ' + (x.status === 'lukket' ? 'g' : t === 'Usikkerhed' ? 'v' : 'a') + '" aria-hidden="true">' + (x.status === 'lukket' ? '✓' : '?') + '</span><span class="a"><b>' + esc(x.noegle) + ' ' + (x.rejser || []).map(function(r){ return '<span class="pill v">' + esc(r) + '</span>'; }).join(' ') + '</b><span style="white-space:normal">' + esc(x.note) + '</span>'
          + '<textarea class="f" data-svar="' + x.id + '" placeholder="Svar / hvordan det blev afklaret" style="width:100%;height:auto;min-height:34px;padding:7px 10px;margin-top:8px" aria-label="Svar">' + esc(x.svar || '') + '</textarea></span>'
          + '<span class="z">' + (x.dolphin_dkk != null ? nf(x.dolphin_dkk) + '<small>Dolphin' + (x.bank_dkk != null ? ' · bank ' + nf(x.bank_dkk) : '') + '</small>' : '') + '<button class="btn' + (x.status === 'lukket' ? ' l' : '') + '" style="margin-top:8px" data-luk="' + x.id + '">' + (x.status === 'lukket' ? 'Genåbn' : 'Gem og luk') + '</button></span></div>'; }).join('') + '</div>'; }).join('')
  + (l.length ? '' : '<div class="card">Ingen punkter.</div>') + '</div>';
}

function sMere(){
  var p = [['AML','Rapport over internationale betalinger med ét klik (Excel + PDF for valgfri periode). Findes i Liquidity-prototypen fra 14.10.','Prototype findes'],
    ['Kundeindbetalinger','Kontoudtog → T-Rex foreslår rejse pr. indbetaling → godkendelse med ét klik. Restbetalinger og overskredne. Findes i «Finance · payments»-prototypen fra 20.–21.10.','Prototype findes'],
    ['Bilag fra mailen','Agenten finder fakturaer og kvitteringer i mailen, gemmer dem i Databanken og omdøber dem til betalingskoden. Kræver adgang til postkassen og en regel for, hvilke afsendere der er bilag.','Nyt ønske 19.11']];
  return hero('Flere sider', 'Det, der hører til menuen, men ikke er med her.', 'Besluttet eller prototypet tidligere — skal med i den samlede menu.')
  + '<div class="grid g2">' + p.map(function(x){ return '<div class="card ph" style="color:var(--ink)"><div class="ch"><span class="t">' + x[0] + '</span><span class="pill v">' + x[2] + '</span></div><p style="margin:0;color:var(--ink2)">' + x[1] + '</p></div>'; }).join('') + '</div>';
}

/* ═══ R1103 (Wendie 09.–10.12.2026): Rapporter til revisor ═══
   De rapporter, Martinsen beder om til bogføringen hvert kvartal og til årsregnskabet (materialelisten 16.01.2026 og Susannes
   liste 05.02.2026), trukket fra Panda i stedet for Dolphin. Kilder: v_rapport_afrejser, v_rapport_solgte_rejser,
   v_rapport_kundebetalinger, v_rapport_leverandoerbetalinger (afstemte tal: omsætning = kundens betalinger, indkøb = ydelserne).
   Hentes først, når siden åbnes. Excel dannes i browseren (XLSX). */
var RSTATUS = { faerdig:'Afrejst', canx:'Afbestilt', bekraeftet:'Bekræftet', bb_sendt:'Bekræftelse sendt', klar_til_afrejse:'Klar til afrejse', god_tur:'På rejse' };
var RMETODE = { bankoverfoersel:'Bankoverførsel', kort:'Kort' };
var RART = { leverandoer:'Leverandør', erstatning:'Erstatning', ikke_rejse:'Ikke en rejse' };
function rEgte(r){ return !/^(mellemlanding|tabt|voided)$/.test(r.status || ''); }
function rS(a, k){ return sum(a, function(r){ return r[k]; }); }
var RBASE = {
  afr: { tabel:'v_rapport_afrejser', orden:'afrejsedato', filter:rEgte,
    kol:[['folder','Folder'],['kundens_efternavn','Efternavn'],['kundens_fornavn','Fornavn'],['solgt_dato','Solgt','d'],['afrejsedato','Afrejse','d'],['hjemkomstdato','Hjemkomst','d'],['status','Status','s'],['afbestilt_dato','Afbestilt','d'],['valuta','Valuta'],['totalpris_kundevaluta','Pris i kundens valuta','n'],['totalpris_dkk','Pris (kr.)','n'],['omsaetning_dkk','Omsætning (kr.)','n'],['indkoeb_dkk','Indkøb (kr.)','n'],['db_dkk','Dækningsbidrag (kr.)','n'],['betalt_bank_dkk','Betalt til leverandører (kr.)','n'],['udestaaende_dkk','Skyldig til leverandører (kr.)','n'],['momsordning','Momsordning']],
    vis:['folder','kundens_efternavn','solgt_dato','afrejsedato','status','totalpris_dkk','indkoeb_dkk','db_dkk'] },
  solgt: { tabel:'v_rapport_solgte_rejser', orden:'bekraeftelsesdato', filter:rEgte,
    kol:[['folder','Folder'],['kundens_efternavn','Efternavn'],['kundens_fornavn','Fornavn'],['bekraeftelsesdato','Solgt','d'],['afrejsedato','Afrejse','d'],['status','Status','s'],['afbestilt_dato','Afbestilt','d'],['valuta','Valuta'],['beloeb_kundevaluta','Pris i kundens valuta','n'],['folder_total_payable_dkk','Pris (kr.)','n'],['indkoeb_dkk','Indkøb (kr.)','n'],['momsordning','Momsordning']],
    vis:['folder','kundens_efternavn','bekraeftelsesdato','afrejsedato','status','folder_total_payable_dkk','indkoeb_dkk'] },
  kunde: { tabel:'v_rapport_kundebetalinger', orden:'transaktionsdato',
    kol:[['folder_number','Folder'],['kundens_efternavn','Efternavn'],['kundens_fornavn','Fornavn'],['transaktionsdato','Dato','d'],['retning','Type','r'],['transaktionsbeloeb_dkk','Beløb (kr.)','n'],['kundens_valuta','Valuta'],['transaktionsbeloeb_kundevaluta','Beløb i kundens valuta','n'],['valutakurs','Kurs','k'],['betalingsmetode','Betalingsmåde','m'],['psp','Indløser'],['konto','Bankkonto'],['afregningsdato','Udbetalt til banken','d'],['gebyr_dkk','Kortgebyr (kr.)','n'],['afrejsedato','Afrejse','d']],
    vis:['folder_number','kundens_efternavn','transaktionsdato','transaktionsbeloeb_dkk','betalingsmetode','afregningsdato','gebyr_dkk'] },
  lev: { tabel:'v_rapport_leverandoerbetalinger', orden:'betalingsdato',
    kol:[['folder','Folder'],['kundens_efternavn','Efternavn'],['afrejsedato','Afrejse','d'],['betalingsdato','Betalt','d'],['omkostningsdato','Omkostningsdato','d'],['leverandoer','Leverandør'],['leverandoerkode','Leverandørkode'],['art','Art','a'],['vareforbrugskonto_economic','Konto i e-conomic'],['beloeb_dkk','Beløb (kr.)','n'],['valuta','Valuta'],['beloeb_valuta','Beløb i valuta','n'],['kurs','Kurs','k'],['bankkonto','Bankkonto'],['bankkonto_economic','Bankkonto i e-conomic'],['bilag','Bilag'],['economic_bilag','Bilag i e-conomic'],['banktekst','Tekst på kontoudtoget'],['note','Note']],
    vis:['folder','kundens_efternavn','afrejsedato','betalingsdato','leverandoer','beloeb_dkk','vareforbrugskonto_economic'] }
};
var RSK = { fo:['folder','Folder'], en:['kundens_efternavn','Efternavn'], fn:['kundens_fornavn','Fornavn'], so:['solgt_dato','Solgt','d'], af:['afrejsedato','Afrejse','d'], st:['status','Status','s'], va:['valuta','Valuta'] };
RBASE.deb = { kol:[RSK.fo,RSK.en,RSK.fn,RSK.so,RSK.af,RSK.st,RSK.va,['pris_val','Pris i kundens valuta','n'],['betalt_val','Betalt i kundens valuta','n'],['saldo_val','Skylder i kundens valuta','n'],['pris_dkk','Pris (kr.)','n'],['betalt_dkk','Betalt (kr.)','n'],['saldo_dkk','Skylder (kr.)','n']],
  vis:['folder','kundens_efternavn','afrejsedato','valuta','pris_val','betalt_val','saldo_val','saldo_dkk'] };
RBASE.kred = { kol:[RSK.fo,RSK.en,RSK.fn,RSK.so,RSK.af,RSK.st,['indkoeb_dkk','Indkøb (kr.)','n'],['betalt_lev','Betalt til leverandører (kr.)','n'],['skyldig_lev','Skyldig til leverandører (kr.)','n']],
  vis:['folder','kundens_efternavn','afrejsedato','status','indkoeb_dkk','betalt_lev','skyldig_lev'] };
RBASE.kforud = { kol:[RSK.fo,RSK.en,RSK.fn,RSK.so,RSK.af,RSK.st,RSK.va,['pris_dkk','Pris (kr.)','n'],['betalt_val','Betalt i kundens valuta','n'],['betalt_dkk','Betalt (kr.)','n']],
  vis:['folder','kundens_efternavn','solgt_dato','afrejsedato','pris_dkk','betalt_dkk'] };
/* Saldolister pr. dato: regnes ud fra de daterede betalinger, så listen kan ses bagud i tid, uanset hvornår noget er afstemt.
   Kunden: pris minus indbetalinger til og med datoen (afbestilt senest på datoen = det beløb, vi beholdt).
   Leverandøren: skyldig i dag plus det, der er betalt efter datoen. Priser og indkøb er dem, rejsen har i dag. */
var RSC = {};
function rSaldo(dd){ if(RSC.dd === dd && RSC.kilde === D.rap) return RSC.r;
  var kb = {}, le = {};
  (D.rap.kunde || []).forEach(function(p){ if(!p.transaktionsdato || p.transaktionsdato > dd) return; var x = kb[p.folder_number] || (kb[p.folder_number] = { d: 0, v: 0 }); x.d += +p.transaktionsbeloeb_dkk || 0; x.v += +p.transaktionsbeloeb_kundevaluta || 0; });
  (D.rap.lev || []).forEach(function(l){ if(l.folder && l.betalingsdato && l.betalingsdato > dd) le[l.folder] = (le[l.folder] || 0) + (+l.beloeb_dkk || 0); });
  var r = (D.rap.afr || []).filter(function(a){ return rEgte(a) && !/test/i.test(a.folder || '') && a.solgt_dato && a.solgt_dato <= dd; }).map(function(a){
    var k = kb[a.folder] || { d: 0, v: 0 }, canx = a.status === 'canx' && (!a.afbestilt_dato || a.afbestilt_dato <= dd), ef = le[a.folder] || 0;
    var o = { folder: a.folder, kundens_efternavn: a.kundens_efternavn, kundens_fornavn: a.kundens_fornavn, solgt_dato: a.solgt_dato, afrejsedato: a.afrejsedato, status: a.status, valuta: a.valuta,
      pris_val: canx ? k.v : +a.totalpris_kundevaluta || 0, betalt_val: k.v, pris_dkk: canx ? +a.omsaetning_dkk || 0 : +a.totalpris_dkk || 0, betalt_dkk: k.d,
      indkoeb_dkk: +a.indkoeb_dkk || 0, skyldig_lev: (+a.udestaaende_dkk || 0) + ef };
    o.saldo_val = o.pris_val - o.betalt_val; o.saldo_dkk = canx ? 0 : (a.valuta === 'DKK' || !o.pris_val ? o.pris_dkk - o.betalt_dkk : o.saldo_val * (o.pris_dkk / o.pris_val));
    o.betalt_lev = o.indkoeb_dkk - o.skyldig_lev; return o; });
  RSC = { dd: dd, kilde: D.rap, r: r }; return r; }
function rSDato(){ var sp = rSpaend(S.rper); return S.rdato || (sp[1] > T0 ? T0 : sp[1]); }
function rI(d, sp){ return !!d && d >= sp[0] && d <= sp[1]; }
var tAfr = function(a){ return [['Omsætning', rS(a,'omsaetning_dkk')], ['Indkøb', rS(a,'indkoeb_dkk')], ['Dækningsbidrag', rS(a,'db_dkk')]]; };
var tPris = function(a){ return [['Pris', rS(a,'totalpris_dkk')], ['Indkøb', rS(a,'indkoeb_dkk')]]; };
var tSolgt = function(a){ return [['Pris', rS(a,'folder_total_payable_dkk')], ['Indkøb', rS(a,'indkoeb_dkk')]]; };
var tLev = function(a){ return [['Betalt', rS(a,'beloeb_dkk')]]; };
/* P = perioden [fra, til] · N = den næste periode · pn/nn = deres navne */
var RAP = [
  { id:'afr', g:'Rejser', base:'afr', ark:'Afrejser', navn:function(pn){ return 'Afrejser i ' + pn; }, f:function(r, P){ return rI(r.afrejsedato, P); }, tot:tAfr },
  { id:'afrfoer', g:'Rejser', base:'afr', ark:'Afrejser solgt før', navn:function(pn){ return 'Afrejser i ' + pn + ', solgt før ' + pn; }, f:function(r, P){ return rI(r.afrejsedato, P) && !!r.solgt_dato && r.solgt_dato < P[0]; }, tot:tPris },
  { id:'afrnaeste', g:'Rejser', base:'afr', ark:'Næste periode solgt før', navn:function(pn, nn){ return 'Afrejser i ' + nn + ', solgt før ' + nn; }, f:function(r, P, N){ return rI(r.afrejsedato, N) && !!r.solgt_dato && r.solgt_dato < N[0]; }, tot:tPris },
  { id:'solgt', g:'Rejser', base:'solgt', ark:'Solgte rejser', navn:function(pn){ return 'Solgte rejser i ' + pn; }, f:function(r, P){ return rI(r.bekraeftelsesdato, P); }, tot:tSolgt },
  { id:'solgtefter', g:'Rejser', base:'solgt', ark:'Solgt, afrejse efter', navn:function(pn){ return 'Solgte rejser i ' + pn + ' med afrejse efter ' + pn; }, f:function(r, P){ return rI(r.bekraeftelsesdato, P) && !!r.afrejsedato && r.afrejsedato > P[1]; }, tot:tSolgt },
  { id:'kind', g:'Kundebetalinger', base:'kunde', ark:'Kundeindbetalinger', navn:function(pn){ return 'Kundeindbetalinger i ' + pn; }, f:function(r, P){ return r.retning === 'ind' && rI(r.transaktionsdato, P); }, tot:function(a){ return [['Indbetalt', rS(a,'transaktionsbeloeb_dkk')], ['Kortgebyr', rS(a,'gebyr_dkk')]]; } },
  { id:'kud', g:'Kundebetalinger', base:'kunde', ark:'Kundeudbetalinger', navn:function(pn){ return 'Kundeudbetalinger i ' + pn; }, f:function(r, P){ return r.retning !== 'ind' && rI(r.transaktionsdato, P); }, tot:function(a){ return [['Betalt retur', -rS(a,'transaktionsbeloeb_dkk')]]; } },
  { id:'lev', g:'Leverandørbetalinger', base:'lev', ark:'Leverandørbetalinger', navn:function(pn){ return 'Leverandørbetalinger i ' + pn; }, f:function(r, P){ return rI(r.betalingsdato, P); },
    tot:function(a){ var f = function(k){ return sum(a.filter(function(r){ return r.art === k; }), function(r){ return r.beloeb_dkk; }); }; return [['På rejser', f('leverandoer')], ['Erstatning modtaget', -f('erstatning')], ['Ikke en rejse', f('ikke_rejse')]]; } },
  { id:'levforud', g:'Leverandørbetalinger', base:'lev', ark:'Betalt, afrejse efter', navn:function(pn){ return 'Betalt i ' + pn + ' for rejser med afrejse efter ' + pn; }, f:function(r, P){ return rI(r.betalingsdato, P) && !!r.afrejsedato && r.afrejsedato > P[1]; }, tot:tLev },
  { id:'levefter', g:'Leverandørbetalinger', base:'lev', ark:'Afrejst, betalt efter', navn:function(pn){ return 'Afrejser i ' + pn + ', betalt til leverandør efter ' + pn; }, f:function(r, P){ return rI(r.afrejsedato, P) && !!r.betalingsdato && r.betalingsdato > P[1]; }, tot:tLev },
  { id:'deb', g:'Saldolister pr. dato', base:'deb', ark:'Debitorliste', navn:function(pn, nn, dn){ return 'Debitorliste pr. ' + dn + ' (kunderne skylder)'; }, rows:function(dd){ return rSaldo(dd).filter(function(o){ return Math.abs(o.saldo_val) >= 1; }); }, tot:function(a){ return [['Skylder', sum(a.filter(function(o){ return o.saldo_dkk > 0; }), function(o){ return o.saldo_dkk; })], ['Betalt for meget', -sum(a.filter(function(o){ return o.saldo_dkk < 0; }), function(o){ return o.saldo_dkk; })]]; } },
  { id:'kred', g:'Saldolister pr. dato', base:'kred', ark:'Kreditorliste', navn:function(pn, nn, dn){ return 'Kreditorliste pr. ' + dn + ' (afrejst, skyldig til leverandører)'; }, rows:function(dd){ return rSaldo(dd).filter(function(o){ return o.afrejsedato && o.afrejsedato <= dd && o.afrejsedato >= AAR + '-01-01' && Math.abs(o.skyldig_lev) >= 1; }); }, tot:function(a){ return [['Skyldig', rS(a,'skyldig_lev')]]; } },
  { id:'forud', g:'Saldolister pr. dato', base:'kred', ark:'Forudbetalt leverandører', navn:function(pn, nn, dn){ return 'Forudbetalt til leverandører pr. ' + dn + ' (afrejse efter)'; }, rows:function(dd){ return rSaldo(dd).filter(function(o){ return o.afrejsedato && o.afrejsedato > dd && Math.abs(o.betalt_lev) >= 1; }); }, tot:function(a){ return [['Forudbetalt', rS(a,'betalt_lev')], ['Skyldig', rS(a,'skyldig_lev')]]; } },
  { id:'kforud', g:'Saldolister pr. dato', base:'kforud', ark:'Kundernes forudbetalinger', navn:function(pn, nn, dn){ return 'Kundernes forudbetalinger pr. ' + dn + ' (afrejse efter)'; }, rows:function(dd){ return rSaldo(dd).filter(function(o){ return o.afrejsedato && o.afrejsedato > dd && Math.abs(o.betalt_dkk) >= 1; }); }, tot:function(a){ return [['Indbetalt', rS(a,'betalt_dkk')]]; } }
];
/* R1103 · kontoudskrifter (Susannes liste 05.02.2026: «kontoudskrifter alle konti, Excel/CSV»). Én pr. bankkonto, i kontoens valuta,
   med løbende saldo. Primosaldo 01.01 = kontoudtogene (vk_reference nb_kurser.primo); linjerne = vk_bank_aar. Kontrolleret 11.12.2026 mod
   saldoen på kontoudtogene (bank_transactions) for DB-DKK, DB-NOK og DB-USD pr. 31.03 og 30.06: ens på øret. */
var BKONTI = [['DB-DKK','DKK','Danske Bank DKK','5822'],['DB-NOK','NOK','Danske Bank NOK','5823'],['DB-USD','USD','Danske Bank USD','5824'],['DB-MC','DKK','Danske Bank Mastercard','6885'],
  ['REV-DKK','DKK','Revolut DKK','5830'],['REV-NOK','NOK','Revolut NOK','5831'],['REV-USD','USD','Revolut USD','5832'],['REV-EUR','EUR','Revolut EUR','5833'],['REV-GBP','GBP','Revolut GBP','5834']];
RBASE.bank = { kol:[['dato','Dato','d'],['tekst','Tekst på kontoudtoget'],['beloeb','Beløb','n'],['valuta','Valuta'],['saldo','Saldo','sv'],['beloeb_dkk','Beløb (kr.)','n'],['kategori','Kategori'],['gl_konto','Konto i e-conomic'],['gl_navn','Kontonavn'],['rejser','Rejse'],['bilag','Bilag'],['linje_nr','Linje i Panda']],
  vis:['dato','tekst','beloeb','saldo','kategori','gl_konto','rejser','bilag'] };
function rBank(k, P){ var p = +((D.primo || {})[k[0]] || 0), L = (D.bank || []).filter(function(l){ return l.k === k[0]; }).slice().sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.i - y.i; });
  L.forEach(function(l){ if(l.d < P[0]) p += +l.b || 0; });
  var s = p, ud = [{ dato: P[0], tekst: 'Primosaldo', valuta: k[1], saldo: Math.round(p * 100) / 100 }];
  L.forEach(function(l){ if(l.d < P[0] || l.d > P[1]) return; s += +l.b || 0;
    ud.push({ dato: l.d, tekst: l.t, beloeb: l.b, valuta: l.v || k[1], saldo: Math.round(s * 100) / 100, beloeb_dkk: l.dkk, kategori: KAT[l.kat] || l.kat || '', gl_konto: l.gl || '', gl_navn: l.gl ? knavn(l.gl) : '', rejser: (l.r || []).join(', '), bilag: l.bl || '', linje_nr: l.i }); });
  var slut = P[1] > T0 ? T0 : P[1]; ud.push({ dato: slut, tekst: 'Ultimosaldo', valuta: k[1], saldo: Math.round(s * 100) / 100 }); return ud; }
BKONTI.forEach(function(k){ RAP.push({ id: 'bank-' + k[0], g: 'Kontoudskrifter', base: 'bank', ark: k[0], bank: k,
  navn: function(pn){ return k[2] + ' (konto ' + k[3] + ') · ' + pn; }, rows: function(dd, P){ return rBank(k, P); },
  tot: function(a){ var f = a[0] || {}, l = a[a.length - 1] || {}; return [['Primo ' + k[1], f.saldo || 0], ['Ultimo ' + k[1], l.saldo || 0]]; } }); });
var RPER = [['q1','1. kvartal'],['q2','2. kvartal'],['q3','3. kvartal'],['q4','4. kvartal'],['aar','Hele ' + AAR]];
function rKv(aar, m1, m2){ var sl = new Date(aar, m2, 0).getDate(), p2 = function(n){ return String(n).padStart(2, '0'); }; return [aar + '-' + p2(m1) + '-01', aar + '-' + p2(m2) + '-' + p2(sl)]; }
function rSpaend(p){ var q = { q1:[1,3], q2:[4,6], q3:[7,9], q4:[10,12] }[p]; return q ? rKv(AAR, q[0], q[1]) : rKv(AAR, 1, 12); }
function rNaeste(p){ return p === 'q1' ? rKv(AAR, 4, 6) : p === 'q2' ? rKv(AAR, 7, 9) : p === 'q3' ? rKv(AAR, 10, 12) : p === 'q4' ? rKv(AAR + 1, 1, 3) : rKv(AAR + 1, 1, 12); }
function rNavn(p){ return p === 'aar' || !{ q1:1, q2:1, q3:1, q4:1 }[p] ? String(AAR) : p.slice(1) + '. kvartal ' + AAR; }
function rNNavn(p){ return p === 'q4' ? '1. kvartal ' + (AAR + 1) : p === 'aar' || !{ q1:1, q2:1, q3:1 }[p] ? String(AAR + 1) : (+p.slice(1) + 1) + '. kvartal ' + AAR; }
function rTitel(R){ return R.navn(rNavn(S.rper), rNNavn(S.rper), rDato(rSDato())); }
function rRaekker(R){ if(R.bank) return R.rows(null, rSpaend(S.rper)); if(R.rows) return D.rap ? R.rows(rSDato()) : []; var B = RBASE[R.base], P = rSpaend(S.rper), N = rNaeste(S.rper), a = (D.rap && D.rap[R.base]) || [];
  return a.filter(function(r){ return (!B.filter || B.filter(r)) && R.f(r, P, N); }); }
function rDato(s){ return s ? s.slice(8,10) + '.' + s.slice(5,7) + '.' + s.slice(0,4) : ''; }
function rCelle(r, k){ var v = r[k[0]], t = k[2];
  if(t === 'n' || t === 'sv') return v == null ? '' : nf2(v);
  if(t === 'k') return v == null || +v === 1 ? '' : (+v).toLocaleString('da-DK', { maximumFractionDigits: 4 });
  if(t === 'd') return rDato(v);
  if(t === 's') return esc(RSTATUS[v] || v || '');
  if(t === 'r') return v === 'ind' ? 'Indbetaling' : 'Udbetaling';
  if(t === 'm') return esc(RMETODE[v] || v || '');
  if(t === 'a') return esc(RART[v] || v || '');
  return esc(v == null ? '' : v); }
function rHent(){ if(D.rap || D.rapHenter) return; D.rapHenter = true; var n = Object.keys(RBASE).filter(function(k){ return RBASE[k].tabel; });
  Promise.all(n.map(function(k){ return alle(RBASE[k].tabel, RBASE[k].orden); })).then(function(x){ D.rap = {}; n.forEach(function(k, i){ D.rap[k] = x[i]; }); D.rapHenter = false; D.rapFejl = ''; if(S.p === 'revisor') tegn(true); })
    .catch(function(e){ D.rapHenter = false; D.rapFejl = String(e && e.message || e); if(S.p === 'revisor') tegn(true); }); }
function rArk(R, a){ var X = window.XLSX, kol = RBASE[R.base].kol, aoa = [kol.map(function(k){ return k[1]; })];
  a.forEach(function(r){ aoa.push(kol.map(function(k){ var v = r[k[0]], t = k[2];
    if(v == null || v === '') return null;
    if(t === 'n' || t === 'k' || t === 'sv') return { t: 'n', v: +v, z: t === 'k' ? '0.0000' : '#,##0.00' };
    if(t === 'd') return { t: 'n', v: Math.round((Date.UTC(+v.slice(0,4), +v.slice(5,7) - 1, +v.slice(8,10)) - Date.UTC(1899, 11, 30)) / 864e5), z: 'dd-mm-yyyy' };
    if(t === 's') return RSTATUS[v] || v; if(t === 'r') return v === 'ind' ? 'Indbetaling' : 'Udbetaling'; if(t === 'm') return RMETODE[v] || v; if(t === 'a') return RART[v] || v;
    return String(v); })); });
  aoa.push(kol.map(function(k, i){ if(i === 0) return R.bank ? 'Bevægelse i perioden' : 'I alt'; return k[2] === 'n' ? { t: 'n', v: Math.round(rS(a, k[0]) * 100) / 100, z: '#,##0.00' } : null; }));
  var ws = X.utils.aoa_to_sheet(aoa);
  ws['!cols'] = kol.map(function(k){ return { wch: k[2] === 'n' || k[2] === 'sv' ? 16 : k[2] === 'd' ? 12 : /note|tekst|bilag$/i.test(k[0]) ? 44 : Math.max(12, k[1].length + 2) }; });
  return ws; }
function rExcel(id){ var X = window.XLSX; if(!X || !X.utils) return toast('Excel-biblioteket er ikke hentet. Genindlæs siden og prøv igen.');
  if(!D.rap) return toast('Rapporterne hentes stadig.');
  var per = rNavn(S.rper), sp = rSpaend(S.rper), wb = X.utils.book_new(), liste = id === 'alle' ? RAP : RAP.filter(function(R){ return R.id === id; });
  if(!liste.length) return;
  if(id === 'alle'){ var ov = [['Rapporter til revisor · ' + per], ['Periode', rDato(sp[0]) + ' – ' + rDato(sp[1])], ['Trukket fra Panda', rDato(T0)], [], ['Rapport', 'Ark', 'Linjer', 'Nøgletal', 'Beløb']];
    RAP.forEach(function(R){ var a = rRaekker(R); R.tot(a).forEach(function(t, i){ ov.push([i ? '' : rTitel(R), i ? '' : R.ark, i ? null : a.length - (R.bank ? 2 : 0), t[0], { t: 'n', v: Math.round(t[1] * 100) / 100, z: '#,##0.00' }]); }); });
    var w0 = X.utils.aoa_to_sheet(ov); w0['!cols'] = [{ wch: 62 }, { wch: 26 }, { wch: 8 }, { wch: 22 }, { wch: 18 }]; X.utils.book_append_sheet(wb, w0, 'Oversigt'); }
  liste.forEach(function(R){ X.utils.book_append_sheet(wb, rArk(R, rRaekker(R)), R.ark); });
  var navn = (id === 'alle' ? 'Rapporter til revisor ' + per : rTitel(liste[0])) + ' (Panda ' + rDato(T0) + ').xlsx';
  try { X.writeFile(wb, navn); toast('Hentet: ' + navn); } catch(e){ toast('Filen kunne ikke dannes: ' + (e && e.message || e)); } }
function sRev(){
  if(!S.rper) S.rper = 'q' + (Math.floor((+T0.slice(5,7) - 1) / 3) + 1);
  rHent();
  var per = rNavn(S.rper), sp = rSpaend(S.rper);
  var valg = '<div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 16px"><span class="seg dk">' + RPER.map(function(p){ return '<button data-rper="' + p[0] + '" class="' + (S.rper === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</span>'
    + (D.rap ? '<button class="btn" data-rx="alle">Hent alle i én Excel-fil</button>' : '') + '</div>';
  var h = hero('Rapporter til revisor', per, rDato(sp[0]) + ' – ' + rDato(sp[1]) + ' · det Martinsen skal bruge til bogføringen og årsregnskabet, trukket fra Panda.');
  if(D.rapFejl) return h + valg + '<div class="card"><p style="margin:0;color:var(--ink2)">Rapporterne kunne ikke hentes: ' + esc(D.rapFejl) + '</p></div>';
  if(!D.rap) return h + valg + '<div class="card"><p style="margin:0;color:var(--ink2)">Henter rapporterne …</p></div>';
  var grupper = [], ud = '';
  RAP.forEach(function(R){ if(grupper.indexOf(R.g) < 0) grupper.push(R.g); });
  grupper.forEach(function(g){ var L = RAP.filter(function(R){ return R.g === g; });
    ud += '<div class="card pad0"><div class="ch"><span class="t">' + g + '</span><span class="c">' + L.length + '</span>' + (L[0].rows && !L[0].bank ? '<span class="r"><input type="date" data-rdato value="' + rSDato() + '" max="' + T0 + '" min="' + (AAR - 1) + '-12-31" style="font:inherit;padding:6px 10px;border:1px solid var(--line);border-radius:10px"></span>' : '') + '</div><div class="sc"><table>'
      + L.map(function(R){ var a = rRaekker(R), t = R.tot(a);
        return '<tr><td class="l" style="white-space:normal;min-width:260px"><b>' + esc(rTitel(R)) + '</b></td><td class="dim" style="white-space:nowrap">' + (a.length - (R.bank ? 2 : 0)) + ' linjer</td>'
          + '<td style="white-space:nowrap">' + t.map(function(x){ return '<span class="dim">' + x[0] + '</span> <b>' + (R.bank ? nf2(x[1]) : nf(x[1])) + '</b>'; }).join(' &nbsp;·&nbsp; ') + '</td>'
          + '<td style="white-space:nowrap"><button class="btn" data-rx="' + R.id + '">Excel</button> <button class="btn l" data-rvis="' + R.id + '">' + (S.rvis === R.id ? 'Skjul' : 'Vis') + '</button></td></tr>'; }).join('')
      + '</table></div></div>'; });
  var tabel = '', V = RAP.filter(function(R){ return R.id === S.rvis; })[0];
  if(V){ var B = RBASE[V.base], a = rRaekker(V), lim = S.rlim || 60, kol = B.kol.filter(function(k){ return B.vis.indexOf(k[0]) >= 0; });
    tabel = '<div class="card pad0" id="rtabel"><div class="ch"><span class="t">' + esc(rTitel(V)) + '</span><span class="c">' + (a.length - (V.bank ? 2 : 0)) + '</span><span class="s">Excel-filen har alle ' + B.kol.length + ' kolonner</span></div><div class="sc"><table><tr>'
      + kol.map(function(k){ return '<th' + (k[2] === 'n' || k[2] === 'sv' ? '' : ' class="l"') + '>' + k[1] + '</th>'; }).join('') + '</tr>'
      + a.slice(0, lim).map(function(r){ return '<tr>' + kol.map(function(k){ var ref = (k[0] === 'folder' || k[0] === 'folder_number') && r[k[0]];
          return '<td class="' + (k[2] === 'n' || k[2] === 'sv' ? (+r[k[0]] < -0.5 ? 'neg' : '') : 'l') + (ref ? ' mono' : '') + '"' + (ref ? ' data-rejse="' + esc(ref) + '" style="cursor:pointer"' : '') + '>' + rCelle(r, k) + '</td>'; }).join('') + '</tr>'; }).join('')
      + (a.length ? '<tr>' + kol.map(function(k, i){ return i === 0 ? '<td class="l"><b>' + (V.bank ? 'Bevægelse i perioden' : 'I alt') + '</b></td>' : k[2] === 'n' ? '<td><b>' + nf2(rS(a, k[0])) + '</b></td>' : '<td></td>'; }).join('') + '</tr>' : '<tr><td colspan="' + kol.length + '" class="dim l">Ingen linjer i perioden.</td></tr>')
      + '</table></div>' + (a.length > lim ? '<p class="note"><button class="btn l" data-rmere="1">Vis flere (' + (a.length - lim) + ' til)</button></p>' : '') + '</div>'; }
  return h + valg + '<div class="grid">' + ud + tabel + '</div>';
}

/* ═══ R1111 (Wendie 11.12.2026): Dolphin — leverandørbetalinger fra kontoudtogene, der skal ligge i Dolphin ═══
   Kilde: v_dolphin_udbetalinger (banklinjer fordelt pr. rejse, kurs = kr. ÷ fakturabeløb i valuta, status mod nyeste
   Dolphin «Vendor Payments Made», der er indlæst i dolphin_betalingslinje). Flueben gemmes i dolphin_registrering.
   Nye kontoudtog og nye Dolphin-rapporter slår igennem af sig selv, næste gang siden åbnes. */
var DST = { mangler:'Mangler i Dolphin', ikke_tjekket:'Ikke tjekket endnu', fundet:'I Dolphin', kursforskel:'I Dolphin – lille kursforskel', fordelt:'I Dolphin – fordelt anderledes', afviger:'Afviger i Dolphin', ikke_fordelt:'Ikke fordelt på rejse' };
var DFAN = [['gor','At afstemme'],['ret','Skal rettes'],['venter','Venter på ny Dolphin-rapport'],['ok','I orden'],['alle','Alle']];
function dHent(tving){ if((D.dol && !tving) || D.dolHenter) return; D.dolHenter = true;
  alle('v_dolphin_udbetalinger', 'betalingsdato').then(function(x){
    D.dol = x.slice().sort(function(a, b){ return a.betalingsdato < b.betalingsdato ? -1 : a.betalingsdato > b.betalingsdato ? 1 : (a.linje_nr - b.linje_nr) || String(a.ref_no).localeCompare(String(b.ref_no)); });
    D.dolHenter = false; D.dolFejl = ''; if(S.p === 'dolphin') tegn(true); })
  .catch(function(e){ D.dolHenter = false; D.dolFejl = String(e && e.message || e); if(S.p === 'dolphin') tegn(true); }); }
function dGruppe(r){ if(r.status === 'fundet' || r.status === 'kursforskel' || r.status === 'fordelt') return 'ok'; if(r.status === 'afviger') return 'ret';
  /* Wendie 12.12.2026: krydset af efter den seneste Dolphin-rapport = venter på ny rapport. Kun hvis den stadig mangler i en NYERE rapport end afkrydsningen, skal den rettes. */
  if(r.registreret){ var reg = String(r.registreret_at || '').slice(0, 10); return (r.status === 'mangler' && r.dolphin_rapport && reg && reg < String(r.dolphin_rapport).slice(0, 10)) ? 'ret' : 'venter'; }
  return 'gor'; }
function dKurs(v){ return v == null ? '' : (+v).toLocaleString('da-DK', { minimumFractionDigits: 4, maximumFractionDigits: 4 }); }
function dRaekker(){ var f = S.dfan || 'gor'; return (D.dol || []).filter(function(r){ return f === 'alle' || dGruppe(r) === f; }); }
function dDolphin(r){ var g = dGruppe(r);
  if(r.status === 'ikke_fordelt') return '<span class="pill a">Fordel banklinjen på en rejse først</span>';
  if(r.status === 'kursforskel') return '<span class="pill g">I Dolphin ' + rDato(r.dolphin_dato) + '</span> <span class="dim">kursforskel ' + nf2(r.beloeb_dkk - r.dolphin_dkk) + ' kr. – reguleres ved årsafslutning</span>';
  if(r.status === 'fordelt') return '<span class="pill g">I Dolphin ' + rDato(r.dolphin_dato) + '</span> <span class="dim">fordelt anderledes på rejserne – samlet beløb stemmer</span>';
  if(g === 'ok') return '<span class="pill g">I Dolphin ' + rDato(r.dolphin_dato) + '</span>';
  if(r.status === 'afviger') return '<span class="pill r">Dolphin ' + nf2(r.dolphin_dkk) + ' kr.</span> <span class="dim">forskel ' + nf2(r.beloeb_dkk - r.dolphin_dkk) + (r.dolphin_kurs && r.kurs && Math.abs(r.dolphin_kurs - r.kurs) >= 0.0001 ? ' · kurs ' + dKurs(r.dolphin_kurs) : '') + '</span>';
  if(g === 'ret') return '<span class="pill r">Krydset af, men ikke fundet i Dolphin</span>';
  if(g === 'venter') return '<span class="pill v">Afstemt ' + (r.registreret_at ? rDato(String(r.registreret_at).slice(0, 10)) : '') + '</span>';
  return '<span class="pill">' + (DST[r.status] || r.status) + '</span>'; }
function dExcel(){ var X = window.XLSX; if(!X || !X.utils) return toast('Excel-biblioteket er ikke hentet. Genindlæs siden og prøv igen.');
  var a = dRaekker(), fan = (DFAN.filter(function(f){ return f[0] === (S.dfan || 'gor'); })[0] || DFAN[0])[1];
  var aoa = [['Betalt', 'Folder', 'Kunde', 'Leverandør', 'Kroner', 'Valuta', 'Valutabeløb', 'Kurs', 'Kursen er fra', 'Bankkonto', 'Bilag', 'Status', 'Dolphin kr.', 'Dolphin dato', 'Afstemt i Dolphin', 'Banklinje']];
  var tal = function(v, z){ return v == null ? null : { t: 'n', v: +v, z: z || '#,##0.00' }; }, dato = function(v){ return v ? { t: 'n', v: Math.round((Date.UTC(+v.slice(0,4), +v.slice(5,7) - 1, +v.slice(8,10)) - Date.UTC(1899, 11, 30)) / 864e5), z: 'dd-mm-yyyy' } : null; };
  a.forEach(function(r){ aoa.push([dato(r.betalingsdato), r.ref_no || '', r.kunde || '', r.leverandoer || '', tal(r.beloeb_dkk), r.faktura_valuta || 'DKK', tal(r.faktura_beloeb), tal(r.kurs, '0.0000'), r.kurs_kilde === 'faktura' ? 'Fakturaen' : r.kurs_kilde === 'bank' ? 'Banken' : '', r.bankkonto || '', r.bilag ? String(r.bilag).split('/').pop() : '', DST[r.status] || r.status, tal(r.dolphin_dkk), dato(r.dolphin_dato), r.registreret ? 'Ja' : '', r.linje_nr]); });
  var ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [12, 9, 18, 30, 14, 7, 14, 9, 12, 10, 26, 22, 14, 12, 10, 9].map(function(w){ return { wch: w }; });
  var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Dolphin'); var navn = 'Dolphin - ' + fan + ' (Panda ' + rDato(T0) + ').xlsx';
  try { X.writeFile(wb, navn); toast('Hentet: ' + navn); } catch(e){ toast('Filen kunne ikke dannes: ' + (e && e.message || e)); } }
function sDolphin(){
  dHent();
  var h = hero('Dolphin', 'Leverandørbetalinger', 'Betalingerne fra kontoudtogene, som skal være afstemt i Dolphin. Ydelserne ligger i Dolphin – afstem eller ret betalingen med beløb og kurs herfra, og sæt flueben. Når en ny Dolphin-rapport indlæses, tjekkes alle linjer igen.');
  if(D.dolFejl) return h + '<div class="card"><p style="margin:0;color:var(--ink2)">Listen kunne ikke hentes: ' + esc(D.dolFejl) + '</p></div>';
  if(!D.dol) return h + '<div class="card"><p style="margin:0;color:var(--ink2)">Henter betalingerne …</p></div>';
  var alleR = D.dol, n = {}, s = {}; DFAN.forEach(function(f){ n[f[0]] = 0; s[f[0]] = 0; });
  alleR.forEach(function(r){ var g = dGruppe(r); n[g]++; s[g] += +r.beloeb_dkk || 0; });
  var r0 = alleR[0] || {};
  var info = r0.dolphin_rapport ? 'Tjekket mod Dolphins «Vendor Payments Made», printet ' + rDato(r0.dolphin_rapport) + '. Betalinger efter ' + rDato(r0.dolphin_til) + ' tjekkes ved næste rapport.' : 'Der er ikke indlæst nogen Dolphin-rapport endnu.';
  var fl = '<div class="grid g4" style="margin-bottom:16px">' + [['gor','At afstemme','v'],['ret','Skal rettes','r'],['venter','Venter på ny rapport',''],['ok','I orden','g']].map(function(k){
    return '<div class="card kpi" data-dfan="' + k[0] + '" style="cursor:pointer' + ((S.dfan || 'gor') === k[0] ? ';outline:2px solid var(--v,#6d5ae6)' : '') + '"><div class="l">' + k[1] + '</div><div class="v">' + n[k[0]] + '</div><div class="u">' + nf(s[k[0]]) + ' kr.</div></div>'; }).join('') + '</div>';
  var valg = '<div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 12px"><span class="seg dk">' + DFAN.map(function(f){ return '<button data-dfan="' + f[0] + '" class="' + ((S.dfan || 'gor') === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</span><button class="btn" data-dx="1">Excel</button><button class="btn l" data-dny="1">Hent igen</button></div>'
    + '<p class="note" style="margin:0 0 14px">' + info + ' Kursen er kroner pr. 1 enhed af leverandørens fakturavaluta.</p>';
  var a = dRaekker(), lim = S.dlim || 150;
  var t = '<div class="card pad0"><div class="sc"><table><tr><th class="l">Afstemt</th><th class="l">Betalt</th><th class="l">Folder</th><th class="l">Kunde</th><th class="l">Leverandør</th><th>Kroner</th><th class="l">Valuta</th><th>Valutabeløb</th><th>Kurs</th><th class="l">Dolphin</th></tr>'
    + a.slice(0, lim).map(function(r){ var i = D.dol.indexOf(r), g = dGruppe(r);
      var fb = g === 'ok' ? '<span class="dim">✓</span>' : r.status === 'ikke_fordelt' ? '' : '<input type="checkbox" data-dreg="' + i + '"' + (r.registreret ? ' checked' : '') + ' style="width:18px;height:18px;cursor:pointer">';
      return '<tr><td class="l">' + fb + '</td><td class="l mono">' + rDato(r.betalingsdato) + '</td><td class="l mono"' + (r.ref_no ? ' data-rejse="' + esc(r.ref_no) + '" style="cursor:pointer"' : '') + '>' + esc(r.ref_no || '—') + '</td><td class="l">' + esc(r.kunde || '') + '</td>'
        + '<td class="l" style="white-space:normal;min-width:160px">' + esc(r.leverandoer || '') + '</td><td' + (+r.beloeb_dkk < 0 ? ' class="neg"' : '') + '><b>' + nf2(r.beloeb_dkk) + '</b></td><td class="l">' + esc(r.faktura_valuta || 'DKK') + '</td>'
        + '<td>' + (r.faktura_beloeb != null ? nf2(r.faktura_beloeb) : '') + '</td><td><b>' + dKurs(r.kurs) + '</b></td><td class="l" style="white-space:normal;min-width:180px">' + dDolphin(r) + '</td></tr>'; }).join('')
    + (a.length ? '' : '<tr><td colspan="10" class="dim l">Ingen betalinger her.</td></tr>') + '</table></div>'
    + (a.length > lim ? '<p class="note"><button class="btn l" data-dmere="1">Vis flere (' + (a.length - lim) + ' til)</button></p>' : '') + '</div>';
  return h + fl + valg + '<div class="grid">' + t + '</div>';
}
/* ═══ R1112 (Wendie 11.12.2026): hvor gamle er tallene? ═══
   Øverst på hver side: hvilke kilder siden bygger på, og hvor nye de er. Live = hentes frisk fra databasen hver gang;
   øjebliksbillede = en fil, der er indlæst i vk_reference (e-conomic, Dolphin-lister, budget, bilagsoptælling) og først ændrer sig, når der indlæses en ny.
   Sætninger, der før var skrevet ind som faste tal, regnes nu ud: bankkontrol, driftslinjer i valuta, revisor/Adtention/forsikringer. */
var KNAVN = { econ_saldobalance:'e-conomic saldobalance', econ_balance:'e-conomic balance', econ_moms:'e-conomic moms', econ_posteringer:'e-conomic posteringer', econ_bankposter:'e-conomic bankposter',
  econ_kontokort_valuta:'e-conomic kontokort i valuta', solgt:'Dolphin solgte rejser', vendor_payments_due:'Dolphin Vendor Payments Due', driftsbudget:'Martinsens driftsbudget',
  bilag_ubrugte:'Bilag i Databanken', bilag_person_mc:'Mastercard-bilag pr. person', kontonavne:'Kontoplan', nb_kurser:'Primosaldi 1. jan' };
var KSIDE = { overblik:['bank','rejser','kurs','econ_saldobalance','solgt','driftsbudget'], budget:['bank','rejser','kurs','driftsbudget','econ_saldobalance'],
  saldo:['bank','rejser','econ_saldobalance','econ_balance','econ_posteringer'], moms:['bank','econ_moms','econ_posteringer'], revisor:['bank','rejser','kurs','nb_kurser'],
  leverandoer:['rejser','bank','vendor_payments_due'], betingelser:['rejser'], dolphin:['bank','rejser','dolphin'], bank:['bank','saldo','bilag_ubrugte','bilag_person_mc','econ_bankposter','econ_posteringer'],
  kurs:['bank','kurs','nb_kurser','econ_kontokort_valuta'], likviditet:['bank','kurs'], ejere:['bank','bilag_person_mc'], afklaring:['rejser','bank','solgt'] };
function dagSiden(d){ return d ? Math.round((Date.parse(T0) - Date.parse(String(d).slice(0, 10))) / 864e5) : 999; }
function econPr(){ var k = (D.kilder || []).filter(function(x){ return x.noegle === 'econ_saldobalance'; })[0]; return (k && k.pr) || (D.ebal && D.ebal.pr) || ''; }
function bankSidst(){ var m = ''; (D.bank || []).forEach(function(l){ if(l.d > m) m = l.d; }); return m; }
function kildeLinje(p){
  var ks = KSIDE[p] || ['bank','rejser','kurs'].concat(Object.keys(KNAVN)), K = {}; (D.kilder || []).forEach(function(x){ K[x.noegle] = x; });
  var ud = ks.map(function(k){
    if(k === 'bank'){ var b = bankSidst(); return ['Kontoudtog til <b>' + rDato(b) + '</b>', dagSiden(b) > 10 ? 'gl' : 'lv']; }
    if(k === 'rejser') return D.rejserLive ? ['Rejser og betalinger <b>live</b>', 'lv'] : ['Rejser: øjebliksbillede', 'gl'];
    if(k === 'kurs'){ var n = nbSidste(); return [(D.nbLive ? 'Nationalbankens kurs ' : 'Kurser (øjebliksbillede) ') + '<b>' + rDato(n) + '</b>', D.nbLive && dagSiden(n) <= 5 ? 'lv' : 'gl']; }
    if(k === 'saldo'){ var s = (D.bsk || []).reduce(function(m, x){ return x.d > m ? x.d : m; }, ''); return s ? ['Bankens saldo til <b>' + rDato(s) + '</b>', dagSiden(s) > 45 ? 'gl' : 'lv'] : null; }
    if(k === 'dolphin'){ var r0 = (D.dol || [])[0]; return r0 && r0.dolphin_rapport ? ['Dolphin Vendor Payments Made <b>' + rDato(r0.dolphin_rapport) + '</b>', dagSiden(r0.dolphin_rapport) > 14 ? 'gl' : 'lv'] : null; }
    var x = K[k]; if(!x) return null;
    return [KNAVN[k] + (x.pr ? ' pr. <b>' + rDato(x.pr) + '</b> · hentet ' : ' · hentet <b>') + rDato(String(x.hentet || '').slice(0, 10)) + (x.pr ? '' : '</b>'), dagSiden(x.hentet) > 14 ? 'gl' : ''];
  }).filter(Boolean);
  var pr = econPr();
  if(pr && pr.slice(5) !== '09-30' && ['overblik','saldo','moms','budget'].indexOf(p) >= 0) ud.push(['e-conomic-sammenligningen er bygget til 30. sep — tilpas den til ' + rDato(pr), 'fx']);
  return '<div class="kilder" title="Grøn kant = opdateres af sig selv · gul = mere end to uger gammel eller ikke live">' + ud.map(function(u){ return '<span class="' + u[1] + '">' + u[0] + '</span>'; }).join('') + '</div>';
}
/* Bankkontrol: primo + kontoudtogets linjer holdt op mod en saldo, der kommer udefra — bankens egen saldo (kontoudtog med saldo)
   og e-conomics balance for kronekonti. Valutakonti i e-conomic står i kroner og kan ikke holdes op mod valutasaldoen. */
function bankKontrol(){
  if(D._bk) return D._bk;
  var mine = function(k, d){ return (+(D.primo || {})[k] || 0) + sum((D.bank || []).filter(function(l){ return l.k === k && l.d <= d; }), function(l){ return l.b; }); };
  var tjek = [];
  (D.bsk || []).forEach(function(x){ if(x.n !== 1) return; var v = mine(x.k, x.d); tjek.push({ k: x.k, kilde: 'banken', d: x.d, ref: x.s, vores: v, diff: v - x.s }); });
  var E = D.ebal; if(E && E.konti && E.pr) BKONTI.forEach(function(a){ if(a[1] !== 'DKK' || !E.konti[a[3]]) return; var v = mine(a[0], E.pr), e = +E.konti[a[3]].ytd || 0; tjek.push({ k: a[0], kilde: 'e-conomic', d: E.pr, ref: e, vores: v, diff: v - e }); });
  var konti = Array.from(new Set(tjek.map(function(t){ return t.k; })));
  return (D._bk = { tjek: tjek, afv: tjek.filter(function(t){ return Math.abs(t.diff) >= 0.01; }), konti: konti, uden: BKONTI.map(function(a){ return a[0]; }).filter(function(k){ return konti.indexOf(k) < 0; }) });
}
function kNavn(k){ var a = BKONTI.filter(function(x){ return x[0] === k; })[0]; return a ? a[2] : k; }
function bankTekst(){
  var K = bankKontrol(); if(!K.tjek.length) return 'Ingen bankkonti kan kontrolleres mod en saldo endnu.';
  var grp = function(kilde){ var a = K.tjek.filter(function(t){ return t.kilde === kilde; }); if(!a.length) return '';
    var ds = Array.from(new Set(a.map(function(t){ return t.d; }))); return a.map(function(t){ return kNavn(t.k); }).join(', ') + ' mod ' + (kilde === 'banken' ? 'bankens saldo' : 'e-conomic') + ' ' + ds.map(fd).join('/'); };
  var t = (K.afv.length ? K.afv.map(function(a){ return kNavn(a.k) + ' afviger ' + nf2(a.diff) + ' mod ' + a.kilde + ' ' + fd(a.d); }).join('; ') + '. ' : 'Bankkonti stemmer: ')
    + [grp('banken'), grp('e-conomic')].filter(Boolean).join('; ') + '.';
  return t + (K.uden.length ? ' ' + K.uden.map(kNavn).join(', ') + ' har ingen saldo at kontrollere mod.' : '');
}
function valutaTekst(){
  var a = (D.bank || []).filter(function(l){ return l.kat === 'drift' && l.v && l.v !== 'DKK'; }); if(!a.length) return '';
  var nb = a.filter(function(l){ return /^Nationalbanken/i.test(l.ks || ''); }).length, kk = a.filter(function(l){ return /kassekladde/i.test(l.ks || ''); }).length;
  return nb + ' af ' + a.length + ' driftslinjer i valuta er omregnet med Nationalbankens kurs på dagen' + (kk ? ', ' + kk + ' har kronebeløbet fra kassekladden' : '') + (a.length - nb - kk > 0 ? ', ' + (a.length - nb - kk) + ' har bankens kronebeløb' : '') + '.';
}
function udgAf(m){ return -sum((D.bank || []).filter(function(l){ return typeof m === 'string' ? l.gl === m : m.test(l.t || ''); }), function(l){ return l.dkk; }); }

/* ═══ Fakturine (Wendie 13.12.2026): Betalingsbetingelser — hver leverandørs betingelser ét sted.
   Kilde: v_leverandoer_betingelser (leverandører med kommende ydelser, gammel tekst og leverandoer_betingelser).
   Fakturine og kontrakt_frist() regner fristen ud herfra, når fakturaen ikke selv har en frist. Rettelser logges i audit_log. ═══ */
var BREGEL = [['dage_foer_ankomst','dage før ankomst'],['dage_efter_faktura','dage efter faktura'],['dage_efter_ophold','dage efter opholdet'],['ved_booking','ved booking'],['efter_faktura_uden_dage','fakturaens egen frist'],['ukendt','ukendt']];
function bRegel(b){ var r = (BREGEL.filter(function(x){ return x[0] === b.regel; })[0] || [b.regel, b.regel])[1];
  var t = (b.dage != null && /^dage/.test(b.regel) ? b.dage + ' ' : '') + r;
  (b.saerperioder || []).forEach(function(s){ t += '<br><small class="dim">' + rDato(s.fra) + '–' + rDato(s.til) + ': ' + (s.dage != null ? s.dage + ' dage' : '') + '</small>'; });
  return t; }
function bHent(tving){ if((D.bet && !tving) || D.betHenter) return; D.betHenter = true;
  db.from('v_leverandoer_betingelser').select('*').order('navn').then(function(r){ D.betHenter = false;
    if(r.error){ D.betFejl = r.error.message; } else { D.bet = r.data || []; D.betFejl = ''; } if(S.p === 'betingelser') tegn(true); }); }
function bFelt(n, l, v, t){ return '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--ink2)">' + l
  + (t === 'area' ? '<textarea data-bf="' + n + '" rows="3" style="font:inherit;padding:6px 8px;border-radius:8px">' + esc(v || '') + '</textarea>'
    : t === 'bm' ? '<select data-bf="' + n + '" style="font:inherit;padding:6px 8px;border-radius:8px">' + [['','–'],['mastercard','Mastercard'],['bankoverfoersel','Bankoverførsel'],['begge','Begge']].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === (v || '') ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'
    : t === 'regel' ? '<select data-bf="' + n + '" style="font:inherit;padding:6px 8px;border-radius:8px">' + BREGEL.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'
    : '<input data-bf="' + n + '" type="' + (t || 'text') + '" value="' + esc(v == null ? '' : v) + '" style="font:inherit;padding:6px 8px;border-radius:8px">') + '</label>'; }
function bForm(l, b){ b = b || { regel: 'dage_foer_ankomst', saerperioder: [] };
  var sp = (b.saerperioder || []).map(function(s){ return rDato(s.fra) + '-' + rDato(s.til) + ' ' + (s.dage != null ? s.dage : ''); }).join('\n');
  return '<tr><td colspan="6" class="l" style="white-space:normal"><div data-bform="' + esc(l.supplier_id) + '" data-bid="' + esc(b.id || '') + '" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;padding:8px 0">'
    + bFelt('kontrakt','Kontrakt', b.kontrakt) + bFelt('gyldig_fra','Gyldig fra', b.gyldig_fra, 'date') + bFelt('gyldig_til','Gyldig til', b.gyldig_til, 'date')
    + bFelt('betales_med','Betales med', b.betales_med || l.betales_med, 'bm') + bFelt('regel','Regel', b.regel, 'regel') + bFelt('dage','Dage', b.dage, 'number') + bFelt('valuta','Valuta', b.valuta)
    + bFelt('saerperioder','Særperioder (én pr. linje: 26.12.2026-04.01.2027 60)', sp, 'area') + bFelt('betalingsmaade','Betaling til', b.betalingsmaade, 'area')
    + bFelt('afbestilling','Afbestilling', b.afbestilling, 'area') + bFelt('tekst','Kontraktens ord', b.tekst, 'area') + bFelt('kilde_fil','Kontrakten i Databanken (sti/link)', b.kilde_fil) + bFelt('note','Note', b.note, 'area')
    + '<div style="display:flex;gap:8px;align-items:flex-end"><button class="btn" data-bgem="1">Gem</button><button class="btn l" data-bluk="1">Fortryd</button><span data-bmsg class="dim"></span></div></div></td></tr>'; }
function sBet(){
  var h = hero('Finance', 'Betalingsbetingelser', 'Hver leverandørs betalingsbetingelser fra kontrakten. Fakturine bruger dem til at regne fristen ud, når fakturaen ikke selv har en. Står fakturaen og kontrakten forskelligt, får du begge på dashboardet og vælger.');
  bHent();
  if(D.betFejl) return h + '<div class="card"><p style="margin:0;color:var(--ink2)">Listen kunne ikke hentes: ' + esc(D.betFejl) + '</p></div>';
  if(!D.bet) return h + '<div class="card"><p style="margin:0;color:var(--ink2)">Henter betingelserne …</p></div>';
  var a = D.bet.slice(), godk = function(l){ return (l.betingelser || []).filter(function(b){ return b.status !== 'forslag'; }); }, mangler = a.filter(function(l){ return !godk(l).length && l.aktive_ydelser > 0; });
  var gammel = function(b){ return b.gyldig_til && b.gyldig_til < T0; };
  var udl = a.filter(function(l){ return (l.betingelser || []).length && (l.betingelser || []).every(gammel) && l.aktive_ydelser > 0; });
  a.sort(function(x, y){ var mx = !godk(x).length ? 0 : 1, my = !godk(y).length ? 0 : 1; return (mx - my) || (y.aktive_ydelser - x.aktive_ydelser) || String(x.navn).localeCompare(String(y.navn)); });
  var kpi = '<div class="grid g4" style="margin-bottom:16px">' + [['Leverandører', a.length, ''], ['Mangler betingelser', mangler.length, 'r'], ['Forslag fra Fakturine', a.filter(function(l){ return (l.betingelser || []).some(function(b){ return b.status === 'forslag'; }); }).length, ''], ['Ydelser uden frist', a.reduce(function(s, l){ return s + (+l.uden_frist || 0); }, 0), '']].map(function(k){
    return '<div class="card kpi"><div class="l">' + k[0] + '</div><div class="v">' + k[1] + '</div></div>'; }).join('') + '</div>';
  var GR = [['mastercard','Betales med Mastercard'],['bankoverfoersel','Betales med bankoverførsel'],['begge','Både Mastercard og bankoverførsel'],['','Ikke betalt endnu – sæt betalingsmåde']];
  var tRow;
  var t0 = '<div class="card pad0"><div class="sc"><table><tr><th class="l">Leverandør</th><th>Kommende ydelser</th><th class="l">Næste ankomst</th><th class="l">Betaling</th><th class="l">Kontrakt og kilde</th><th class="l"></th></tr>'
    ;
  tRow = function(l){ var bs = l.betingelser || [], aaben = S.bres === l.supplier_id;
      var bet = bs.length ? bs.map(function(b){ return '<div style="margin-bottom:6px' + (gammel(b) ? ';opacity:.5' : '') + '">' + (b.status === 'forslag' ? '<small style="color:var(--v,#8e7cff)">Forslag fra Fakturine</small><br>' : '') + bRegel(b) + (b.status === 'forslag' ? ' <button class="btn" style="padding:0 8px;height:24px;font-size:11px" data-bgk="' + esc(b.id) + '">Godkend forslag</button>' : '') + '</div>'; }).join('') : '<span style="color:var(--r,#c2653f)">Mangler</span>' + (l.gammel_tekst ? '<br><small class="dim">' + esc(l.gammel_tekst) + '</small>' : '');
      var kil = bs.map(function(b){ return '<div style="margin-bottom:6px' + (gammel(b) ? ';opacity:.5' : '') + '"><b>' + esc(b.kontrakt || '') + '</b>' + (b.gyldig_fra || b.gyldig_til ? ' <small class="dim">' + rDato(b.gyldig_fra) + '–' + rDato(b.gyldig_til) + (gammel(b) ? ' (udløbet)' : '') + '</small>' : '')
          + (b.note ? '<br><small class="dim">' + esc(b.note) + '</small>' : '') + (b.kilde_fil ? '<br><small>' + (/^https:/.test(b.kilde_fil) ? '<a href="' + esc(b.kilde_fil) + '" target="_blank" rel="noopener">Kontrakten</a>' : esc(b.kilde_fil)) + '</small>' : '')
          + '<br><small class="dim">Tjekket ' + rDato(b.sidst_tjekket) + (b.tjekket_af ? ' · ' + esc(b.tjekket_af) : '') + '</small> <button class="btn l" style="padding:0 8px;height:24px;font-size:11px" data-bret="' + esc(l.supplier_id) + '|' + esc(b.id) + '">Ret</button></div>'; }).join('');
      var row = '<tr><td class="l" style="white-space:normal;min-width:170px"><b>' + esc(l.navn) + '</b><br><small class="dim">' + esc(l.type || '') + (l.betales_med && !l.betales_med_sat ? ' · ud fra banken (' + (l.betalt_kort || 0) + ' kort, ' + (l.betalt_overfoersel || 0) + ' overførsler)' : '') + '</small></td><td>' + (l.aktive_ydelser || '') + (l.uden_frist ? '<br><small class="dim">' + l.uden_frist + ' uden frist</small>' : '') + '</td><td class="l mono">' + rDato(l.naeste_ankomst) + '</td>'
        + '<td class="l" style="white-space:normal;min-width:180px">' + bet + '</td><td class="l" style="white-space:normal;min-width:240px">' + kil + '</td><td class="l"><button class="btn l" data-bny="' + esc(l.supplier_id) + '">' + (bs.length ? 'Tilføj' : 'Udfyld') + '</button></td></tr>';
      if(aaben) row += bForm(l, bs.filter(function(b){ return b.id === S.bbid; })[0]);
      return row; };
  var t = GR.map(function(g){ var aa = a.filter(function(l){ return (l.betales_med || '') === g[0]; }); if(!aa.length) return '';
    return '<h3 style="margin:18px 0 8px">' + g[1] + ' <small class="dim">(' + aa.length + ')</small></h3>' + t0 + aa.map(tRow).join('') + '</table></div></div>'; }).join('');
  return h + kpi + '<p class="note" style="margin:0 0 14px">Rækker uden betingelser står øverst. Gråt = kontrakten er udløbet. Ved flere gyldige kontrakter bruger Fakturine den strengeste frist.</p><div class="grid">' + t + '</div>';
}
function bLaes(el){ var o = {}; el.querySelectorAll('[data-bf]').forEach(function(f){ o[f.dataset.bf] = f.value.trim(); });
  var sp = []; (o.saerperioder || '').split('\n').forEach(function(l){ var m = l.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s*-\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d+)/);
    if(m) sp.push({ fra: m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), til: m[6] + '-' + ('0' + m[5]).slice(-2) + '-' + ('0' + m[4]).slice(-2), dage: +m[7] }); else if(l.trim()) throw new Error('Særperiode kan ikke læses: ' + l); });
  return { kontrakt: o.kontrakt || null, gyldig_fra: o.gyldig_fra || null, gyldig_til: o.gyldig_til || null, regel: o.regel, dage: o.dage === '' ? null : +o.dage, saerperioder: sp,
    valuta: o.valuta || null, betales_med: o.betales_med || null, betalingsmaade: o.betalingsmaade || null, afbestilling: o.afbestilling || null, tekst: o.tekst || null, kilde_fil: o.kilde_fil || null, note: o.note || null,
    status: 'godkendt', sidst_tjekket: T0, tjekket_af: window.MYEMAIL || null, updated_at: new Date().toISOString() }; }
async function bGem(el){ var msg = el.querySelector('[data-bmsg]'); try {
    var r = bLaes(el); if(/^dage/.test(r.regel) && r.dage == null) throw new Error('Skriv antal dage.');
    var q = el.dataset.bid ? db.from('leverandoer_betingelser').update(r).eq('id', el.dataset.bid) : db.from('leverandoer_betingelser').insert(Object.assign({ supplier_id: el.dataset.bform }, r));
    var x = await q.select('id'); if(x.error) throw new Error(x.error.message); if(!x.data || !x.data.length) throw new Error('Intet blev gemt.');
    S.bres = ''; S.bbid = ''; D.bet = null; bHent(true);
  } catch(e){ if(msg){ msg.textContent = String(e.message || e); msg.style.color = 'var(--r,#c2653f)'; } } }

/* ═══ KONTROL — R1137 (Wendie 25.12.2026: «byg aktiver = passiver + egenkapital», «byg kontrolside»).
   Banken og Panda skal fortælle samme historie fra hver sin side. Siden regner intet nyt ind i resultatet; den lægger tallene op mod hinanden:
     1) bankens egen saldo pr. konto (bank_saldo_punkt, aflæst fra kontoudskrifterne) mod primo + banklinjer
     2) hver lås: kundesiden, leverandørsiden, penge retur, rejsernes indkøb, omsætningen, linjer uden kategori
     3) balancen pr. 1. januar og i dag: aktiver − gæld − egenkapital. Forskellen 1. januar er åbningsforskellen mod e-conomic
        (to måder at opgøre forudbetalinger på); det, der er opstået i året, skal være nul.
   Poster, Panda ikke selv fører (moms, skat, løn, RGF, mellemregning), tages fra e-conomics balance 1. januar og flyttes med årets banklinjer. ═══ */
var KT = null;
function kontrolData(){
  if(KT) return KT;
  var M = model(2026), d = M.sidste, d0 = (AAR - 1) + '-12-31', A1 = AAR + '-01-01';
  var B = D.bank.filter(function(l){ return l.d <= d; });
  /* 1 · bankens saldo */
  var konti = BKONTI.map(function(a){ var k = a[0], p = +((D.primo || {})[k] || 0), L = D.bank.filter(function(l){ return l.k === k; });
    var pts = (D.bsp || []).filter(function(x){ return x.k === k; }).sort(function(x, y){ return x.d < y.d ? -1 : 1; }).map(function(x){ return { d: x.d, bank: x.s, fil: x.fil, vores: p + sum(L.filter(function(l){ return l.d <= x.d; }), function(l){ return l.b; }) }; });
    var sen = pts.length ? pts[pts.length - 1] : null;
    return { k: k, v: a[1], navn: a[2], pts: pts, sen: sen, afv: pts.filter(function(x){ return Math.abs(x.vores - x.bank) >= 0.005; }), ult: p + sum(L, function(l){ return l.b; }), efter: sen ? L.filter(function(l){ return l.d > sen.d; }).length : L.length, sidst: L.reduce(function(m, l){ return l.d > m ? l.d : m; }, '') }; });
  /* 2 · låsene */
  var kunde = (D.forud || []).filter(function(x){ return x.a === 'kunde'; });
  var psp = function(t){ return sum(D.kort || [], function(x){ return x.d <= t && (!x.s || x.s > t) ? x.b : 0; }); };
  var fee = sum(D.kortgebyr || [], function(x){ return x.d <= d ? x.b : 0; });
  var kundeBank = sum(B, function(l){ return l.kat === 'kunde' || (l.kat === 'refusion' && l.dkk < 0) ? l.dkk : 0; });
  var P26 = sum(kunde, function(x){ return x.d >= A1 && x.d <= d ? x.b : 0; });
  var kkL = (D.kkurs || []).filter(function(x){ return x.d >= A1 && x.d <= d; }), kkS = sum(kkL, function(x){ return x.b; });
  var kundePanda = P26 - psp(d) + psp(d0) - fee + kkS;
  var F = (D.ford || []).filter(function(x){ return x.d <= d; }), Fok = F.filter(function(x){ return x.kat !== 'kunde'; });
  var levBank = -sum(B, function(l){ return l.kat === 'leverandoer' ? l.dkk : 0; }), levF = sum(F, function(x){ return x.kat === 'leverandoer' ? x.b : 0; });
  var retBank = sum(B, function(l){ return l.kat === 'refusion' && l.dkk > 0 ? l.dkk : 0; }), retF = -sum(F, function(x){ return x.kat === 'refusion' ? x.b : 0; });
  var paaKunde = F.filter(function(x){ return x.kat === 'kunde'; });
  var afr = D.rejser.filter(function(r){ return r.afrejse <= d; }), afrRef = {}; afr.forEach(function(r){ afrRef[r.ref_no] = 1; });
  var dir = sum(afr, function(r){ return r.omkostning_dkk; }), foerAfr = sum(afr, function(r){ return r.foer_aar_dkk || 0; }), udest = sum(afr, function(r){ return r.udestaaende_dkk || 0; });
  var Fa = sum(Fok, function(x){ return x.hr && !x.erst && afrRef[x.r] ? x.b : 0; });
  var oms = sum(afr, function(r){ return r.omsaetning_dkk; }), betAfr = sum(kunde, function(x){ return afrRef[x.r] && x.d <= d ? x.b : 0; }), rk0 = sum(refKurs(d), function(x){ return x.b; });
  var uklare = D.bank.filter(function(l){ return l.uk; }), udenKat = D.bank.filter(function(l){ return !l.kat; });
  var uden = udenRejse().filter(function(x){ return x.d <= d; });
  /* 3 · balancen */
  var bankNB = function(t, mc){ return sum(BKONTI, function(a){ if((a[0] === 'DB-MC') !== !!mc) return 0; var u = +((D.primo || {})[a[0]] || 0) + sum(D.bank, function(l){ return l.k === a[0] && l.d <= t ? l.b : 0; }); return u * (a[1] === 'DKK' ? 1 : (nbKurs(a[1], t) || 0)); }); };
  var levForud = function(t){ return sum(Fok, function(x){ return x.hr && !x.erst && x.d <= t && x.af > t ? x.b : 0; }) + foerAar(t); };
  var kred = function(t){ return sum(Fok, function(x){ return x.hr && !x.erst && x.d > t && x.af && x.af <= t ? x.b : 0; }) + sum(D.rejser, function(r){ return r.afrejse <= t ? (r.udestaaende_dkk || 0) : 0; }); };
  var forudK = function(t){ return sum(kunde, function(x){ return x.d <= t && x.af > t ? x.b : 0; }); };
  var deb = function(t){ return sum(kunde, function(x){ return x.d > t && x.d <= d && x.af <= t ? x.b : 0; }); };
  var EGNE = { '5822':1,'5823':1,'5824':1,'5830':1,'5831':1,'5832':1,'5833':1,'5834':1,'6885':1,'5600':1,'5610':1,'5661':1,'6834':1,'6837':1 }, EKK = { '6110':1,'6130':1,'6141':1 };
  var e0 = 0, ek0 = 0, e0n = 0; (D.saldo || []).forEach(function(x){ var nr = String(x.nr || ''); if(!/^\d{4}$/.test(nr) || +nr < 5000) return; var pr = (+x.ytd || 0) - (+x.per || 0);
    if(EKK[nr]) ek0 -= pr; else if(!EGNE[nr]){ e0 += pr; if(Math.abs(pr) >= 0.5) e0n++; } });
  var balLinje = function(l){ return l.kat === 'skat' || l.kat === 'laan' || l.kat === 'mellemregning' || (l.kat === 'drift' && !kontoAf(l)); };
  var andre = function(t){ return e0 - sum(D.bank, function(l){ return l.d <= t && balLinje(l) ? l.dkk : 0; }) + sum(D.bank, function(l){ return l.d <= t && kontoAf(l) ? (l.mv || 0) : 0; }); };
  var resNu = M.sum('res','F',0,12) + erstatning(d) + (M.kursNu || 0) + (M.veksNu || 0) + (M.ovrNu || 0);
  var udb = function(t){ return sum(D.bank, function(l){ return l.kat === 'udbytte' && l.d <= t ? l.dkk : 0; }); };
  var bal = function(t, res){ var x = { bank: bankNB(t, 0), mc: -bankNB(t, 1), levForud: levForud(t), psp: psp(t), deb: deb(t), forud: forudK(t), kred: kred(t), andre: -andre(t), ek0: ek0, res: res, udb: -udb(t) };
    x.akt = x.bank + x.levForud + x.psp + x.deb; x.gaeld = x.mc + x.forud + x.kred + x.andre; x.ek = x.ek0 + x.res - x.udb; x.diff = x.akt - x.gaeld - x.ek; return x; };
  var b0 = bal(d0, 0), b1 = bal(d, resNu), U = b1.diff - b0.diff;
  var tr = veksling(d).undervejs;
  var laase = [
    { n: 'Bankens saldo pr. konto', a: konti.filter(function(k){ return k.sen; }).length + ' af ' + konti.length + ' konti · ' + sum(konti, function(k){ return k.pts.length; }) + ' kontrolpunkter', diff: sum(konti, function(k){ return sum(k.afv, function(x){ return Math.abs(x.vores - x.bank); }); }), tol: 0.005, mangler: konti.some(function(k){ return !k.sen; }), note: 'Primo + alle banklinjer til og med datoen skal give bankens egen saldo på øret.' },
    { n: 'Alle banklinjer har en kategori', a: D.bank.length + ' linjer', diff: udenKat.length, tol: 0.5, antal: 1, note: uklare.length ? uklare.length + ' linjer står som uklare (' + nf(-sum(uklare, function(l){ return l.dkk; })) + ' kr.) — de tæller med, men kontoen er ikke afgjort.' : 'Ingen uklare linjer.' , gul: uklare.length > 0 },
    { n: 'Kundesiden', a: 'bank ' + nf(kundeBank) + ' · Panda ' + nf(kundePanda), diff: kundeBank - kundePanda, tol: 1000, note: 'Bankens kundelinjer og refusioner mod registrerede kundebetalinger, minus kort der ikke er udbetalt endnu (' + nf(psp(d)) + ') og kortgebyr (' + nf(fee) + ')' + (kkL.length ? ', plus kursforskel på ' + kkL.length + ' betalinger i anden valuta (' + (kkS < 0 ? '−' : '') + nf2(Math.abs(kkS)) + ' kr., står i resultatet)' : '') + '.' },
    { n: 'Leverandørsiden', a: 'bank ' + nf(levBank) + ' · fordelt ' + nf(levF), diff: levBank - levF, tol: 100, note: 'Hver leverandørbetaling i banken skal være fordelt fuldt ud på rejser eller navngivne poster.' },
    { n: 'Penge retur og erstatninger', a: 'bank ' + nf(retBank) + ' · fordelt ' + nf(retF), diff: retBank - retF, tol: 1000, note: 'Penge retur fra leverandører og forsikring skal være lagt på en rejse eller som erstatning.' },
    { n: 'Rejsernes indkøb', a: 'ydelser ' + nf(dir) + ' · betalt ' + nf(Fa + foerAfr) + ' · skyldigt ' + nf(udest), diff: dir - Fa - foerAfr - udest, tol: 100, note: 'Indkøbet på de afrejste rejser = betalt i år + betalt før årets start + det, der ikke er betalt endnu.' },
    { n: 'Omsætningen', a: 'resultat ' + nf(oms) + ' · betalinger ' + nf(betAfr), diff: oms - betAfr - rk0, tol: 1, note: 'Omsætningen på de afrejste rejser = kundernes betalinger' + (Math.abs(rk0) >= 0.5 ? ' (kurstab på fuldt refunderede rejser, ' + nf(rk0) + ' kr., står for sig i resultatet).' : '.') },
    { n: 'Kundebetalinger i leverandørfordelingen', a: paaKunde.length + ' dele · ' + nf(sum(paaKunde, function(x){ return x.b; })) + ' kr.', diff: paaKunde.length, tol: 0.5, antal: 1, note: paaKunde.length ? 'Indbetalinger fra kunder er skrevet ind som om de var betalinger til leverandører: ' + Array.from(new Set(paaKunde.map(function(x){ return x.r; }))).join(', ') + '. De tæller ikke med her på siden, men skal fjernes fra fordelingen.' : 'Ingen.' },
    { n: 'Balancen går op', a: 'aktiver − gæld − egenkapital', diff: U, tol: 1000, note: 'Forskellen, der er opstået i året. Den skal være nul; småbeløb er kursafrunding på kortudbetalinger i norske kroner.' + (tr ? ' En overførsel mellem egne konti er undervejs og holdes ude af vekslingstabet.' : '') }
  ];
  laase.forEach(function(l){ l.ok = Math.abs(l.diff) < l.tol && !l.mangler; l.farve = l.mangler ? 'a' : !l.ok ? 'r' : l.gul ? 'a' : (!l.antal && Math.abs(l.diff) >= 1) ? '' : 'g'; });
  return (KT = { d: d, d0: d0, konti: konti, laase: laase, b0: b0, b1: b1, U: U, e0n: e0n, uden: uden, kurs: refKurs(d), kkurs: kkL, paaKunde: paaKunde, roede: laase.filter(function(l){ return l.farve === 'r'; }).length, gule: laase.filter(function(l){ return l.farve === 'a'; }).length, stoerst: Math.max.apply(null, laase.filter(function(l){ return !l.antal; }).map(function(l){ return Math.abs(l.diff); })), klar: !!(D.fordOk && D.kortOk && (D.bsp || []).length && (D.saldo || []).length && (D.forud || []).length) });
}
function sKontrol(){
  var K = kontrolData(), b0 = K.b0, b1 = K.b1;
  if(!K.klar) return hero('Kontrol', 'Kontrollen kan ikke regnes endnu.', 'Der mangler data: bankens saldo, fordelingen, kortbetalingerne eller e-conomics balance kunne ikke hentes. Genindlæs siden.');
  var kr = function(x){ return (x < 0 ? '−' : '') + nf(Math.abs(x)); }, kr2 = function(x){ return (x < 0 ? '−' : '') + nf2(Math.abs(x)); };
  var pil = function(l){ return '<span class="pill ' + l.farve + '">' + (l.mangler ? 'mangler saldo' : l.farve === 'g' ? 'stemmer' : l.antal ? (l.ok ? 'se noten' : nf(l.diff) + ' stk.') : (l.diff > 0 ? '+' : '−') + (Math.abs(l.diff) < 100 ? nf2(Math.abs(l.diff)) : nf(Math.abs(l.diff))) + ' kr.') + '</span>'; };
  var h = hero('Kontrol · bank indlæst til ' + fd(K.d), K.roede ? K.roede + (K.roede === 1 ? ' lås er' : ' låse er') + ' ikke lukket.' : 'Alle låse er lukket.',
    calc([['Låse, der er lukket', (K.laase.length - K.roede) + ' af ' + K.laase.length], ['Ikke lukket', String(K.roede)], ['Største forskel i en lukket lås', kr(K.stoerst) + ' kr.'], ['= Uforklaret i balancen i år', kr(K.U) + ' kr.', 'st']]));
  var t1 = '<div class="card pad0"><div class="ch"><span class="t">Låsene</span><span class="s">Banken på den ene side, Panda på den anden</span></div><div class="sc"><table>'
    + '<tr><th class="l">Lås</th><th class="l">Tallene</th><th>Forskel</th></tr>'
    + K.laase.map(function(l){ return '<tr><td class="wrapc" style="text-align:left"><b>' + l.n + '</b><br><span class="dim">' + l.note + '</span></td><td class="wrapc" style="text-align:left">' + l.a + '</td><td>' + pil(l) + '</td></tr>'; }).join('')
    + '</table></div></div>';
  var t2 = '<div class="card pad0"><div class="ch"><span class="t">Bankens saldo pr. konto</span><span class="s">Aflæst fra kontoudskrifterne · i kontoens valuta</span></div><div class="sc"><table>'
    + '<tr><th class="l">Konto</th><th>Seneste saldo fra banken</th><th>Panda samme dag</th><th>Forskel</th><th>Kontrolpunkter</th><th>Panda i dag</th><th>Linjer efter seneste saldo</th></tr>'
    + K.konti.map(function(k){ var s = k.sen; return '<tr><td class="l"><b>' + k.navn + '</b></td><td>' + (s ? nf2(s.bank) + ' <span class="dim">' + k.v + ' · ' + fd(s.d) + '</span>' : '<span class="dim">ingen</span>') + '</td><td>' + (s ? nf2(s.vores) : '') + '</td><td>' + (s ? (Math.abs(s.vores - s.bank) < 0.005 ? '<span class="pill g">stemmer</span>' : '<span class="pill r">' + kr2(s.vores - s.bank) + '</span>') : '<span class="pill a">mangler</span>') + '</td><td>' + (k.pts.length ? (k.pts.length - k.afv.length) + ' af ' + k.pts.length + ' stemmer' : '—') + '</td><td>' + nf2(k.ult) + ' <span class="dim">' + k.v + '</span></td><td>' + (k.efter ? '<span class="pill a">' + k.efter + ' til ' + fd(k.sidst) + '</span>' : '<span class="dim">0</span>') + '</td></tr>'; }).join('')
    + '</table></div><p class="note">Hvert kontrolpunkt er bankens egen saldo ved dagens slutning (31. marts, 30. juni, 30. september og seneste kontoudskrift). Linjer efter seneste saldo er ikke kontrolleret endnu — de bliver det, når næste kontoudskrift læses ind med saldo.</p></div>';
  var br = function(navn, f, note, fed, cls){ var a = f(b0), c = f(b1), w = fed ? ['<b>','</b>'] : ['','']; return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td class="wrapc" style="text-align:left">' + w[0] + navn + w[1] + (note ? '<br><span class="dim">' + note + '</span>' : '') + '</td><td>' + w[0] + kr(a) + w[1] + '</td><td>' + w[0] + kr(c) + w[1] + '</td><td>' + w[0] + kr(c - a) + w[1] + '</td></tr>'; };
  var hd = function(t){ return '<tr><th class="l" colspan="4">' + t + '</th></tr>'; };
  var t3 = '<div class="card pad0"><div class="ch"><span class="t">Balancen · aktiver = gæld + egenkapital</span><span class="s">Pandas egne tal · valutakonti til Nationalbankens kurs på dagen</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th><th>1. januar</th><th>' + fd(K.d) + '</th><th>Bevægelse</th></tr>'
    + hd('Aktiver')
    + br('Bankkonti', function(b){ return b.bank; }, 'otte konti i Danske Bank og Revolut')
    + br('Betalt forud til leverandører', function(b){ return b.levForud; }, 'betalinger for rejser, der ikke er afrejst')
    + br('Kortbetalinger undervejs', function(b){ return b.psp; }, 'betalt af kunden, ikke udbetalt fra kortindløseren endnu')
    + br('Tilgodehavende hos kunder', function(b){ return b.deb; }, 'afrejste rejser, der ikke var betalt på dagen')
    + br('Aktiver i alt', function(b){ return b.akt; }, '', 1)
    + hd('Gæld')
    + br('Mastercard', function(b){ return b.mc; })
    + br('Modtaget forud fra kunder', function(b){ return b.forud; }, 'indbetalinger for rejser, der ikke er afrejst')
    + br('Skyldigt til leverandører', function(b){ return b.kred; }, 'afrejste rejser med ydelser, der ikke var betalt på dagen')
    + br('Øvrige poster, netto', function(b){ return b.andre; }, 'moms, skat, løn, Rejsegarantifonden og mellemregning · e-conomic 1. januar (' + K.e0n + ' konti) flyttet med årets banklinjer')
    + br('Gæld i alt', function(b){ return b.gaeld; }, '', 1)
    + hd('Egenkapital')
    + br('Egenkapital 1. januar', function(b){ return b.ek0; }, 'e-conomic: anpartskapital, overført resultat og udbytte fra før')
    + br('Årets resultat før afskrivninger og skat', function(b){ return b.res; }, 'samme tal som på Overblik')
    + br('Udbytte betalt i året', function(b){ return -b.udb; })
    + br('Egenkapital i alt', function(b){ return b.ek; }, '', 1)
    + hd('Kontrol')
    + br('Aktiver − gæld − egenkapital', function(b){ return b.diff; }, 'tallet 1. januar er åbningsforskellen mod e-conomic; bevægelsen er det, der er opstået i året og skal være nul', 1)
    + '</table></div><p class="note"><b>Åbningsforskellen</b> på ' + kr(b0.diff) + ' kr. findes allerede 1. januar og er ikke en fejl i årets tal: Panda opgør forudbetalinger rejse for rejse efter de penge, der faktisk er gået ind og ud, mens Martinsen bogfører hele salgsprisen og et tilgodehavende. <b>Bevægelsen</b> på ' + kr(K.U) + ' kr. er kontrollen: alt, der er sket på banken i år, er landet i resultatet eller i en af posterne ovenfor. Afskrivninger, skat og skyldige omkostninger pr. dags dato er ikke med.</p></div>';
  var t4 = (K.uden.length || K.kurs.length || K.kkurs.length) ? '<div class="card pad0"><div class="ch"><span class="t">Poster uden kunderejse</span><span class="s">Fundet af kontrollen · nu med i resultatet</span></div><div class="sc"><table>'
    + '<tr><th class="l">Post</th><th class="l">Hvor i resultatet</th><th>Kr.</th></tr>'
    + K.uden.filter(function(x){ return Math.abs(x.b) >= 0.5; }).map(function(x){ return '<tr><td class="wrapc" style="text-align:left"><b>' + esc(x.r) + '</b><br><span class="dim">' + fd(x.d) + ' · linje ' + x.i + ' · ' + esc(x.note || x.m) + '</span></td><td class="l">' + (x.studie ? 'Løn og drift · 2770 Rejseudgifter' : 'Kurstab og gebyr på retur og refusion') + '</td><td>' + kr(x.b) + '</td></tr>'; }).join('')
    + K.kurs.map(function(x){ return '<tr><td class="wrapc" style="text-align:left"><b>' + esc(x.r) + (x.navn ? ' · ' + esc(x.navn) : '') + '</b><br><span class="dim">Kunden har fået alt retur i egen valuta; forskellen i kroner mellem ind og ud</span></td><td class="l">Kurstab og gebyr på retur og refusion</td><td>' + kr(x.b) + '</td></tr>'; }).join('')
    + K.kkurs.map(function(x){ return '<tr><td class="wrapc" style="text-align:left"><b>' + esc(x.r) + '</b><br><span class="dim">' + fd(x.d) + ' · ' + esc(x.linje) + ' · rejsen er i kroner, kunden betalte i anden valuta: krediteret ' + nf2(x.kunde) + ' kr., banken fik ' + nf2(x.bank) + ' kr.</span></td><td class="l">Kurstab og gebyr på kundebetalinger, retur og refusion</td><td>' + kr2(-x.b) + '</td></tr>'; }).join('')
    + '</table></div><p class="note">Positive tal er udgifter. Disse dele af leverandørbetalinger lå i fordelingen uden en kunderejse og talte derfor hverken i rejsernes indkøb eller i driften.</p></div>' : '';
  return h + '<div class="grid" style="gap:14px">' + t1 + t2 + t3 + t4 + '</div>';
}
var TEGN = { overblik: sOverblik, budget: sBudget, saldo: sSaldo, kontrol: sKontrol, moms: sMoms, revisor: sRev, leverandoer: sLev, betingelser: sBet, dolphin: sDolphin, bank: sBank, kurs: sKurs, likviditet: sLikv, ejere: sEjere, afklaring: sAfk, mere: sMere };
function tegn(behold){ var sk = API.sk(), y = sk ? sk.scrollTop : 0; API.S = S; menu(); $('side').innerHTML = kildeLinje(S.p) + TEGN[S.p](); if(sk) sk.scrollTop = behold ? y : sk.scrollTop; }
function go(p){ if(!TEGN[p]) p = 'overblik'; S.p = p; tegn(); var sk0 = API.sk(); if(sk0) sk0.scrollTop = 0; var t = INDRE.querySelector('#tabs .on'); if(t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' }); }

INDRE.addEventListener('click', function(ev){
  var e = ev.target.closest('[data-go]'); if(e) return go(e.dataset.go);
  e = ev.target.closest('[data-rper]'); if(e){ S.rper = e.dataset.rper; S.rdato = ''; S.rlim = 60; return tegn(true); }
  e = ev.target.closest('[data-rvis]'); if(e){ S.rvis = S.rvis === e.dataset.rvis ? '' : e.dataset.rvis; S.rlim = 60; tegn(true); var rt = $('rtabel'); if(rt && rt.scrollIntoView) rt.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  e = ev.target.closest('[data-rx]'); if(e) return rExcel(e.dataset.rx);
  e = ev.target.closest('[data-dfan]'); if(e){ S.dfan = e.dataset.dfan; S.dlim = 150; return tegn(true); }
  e = ev.target.closest('[data-dx]'); if(e) return dExcel();
  e = ev.target.closest('[data-dny]'); if(e){ D.dol = null; dHent(true); return tegn(true); }
  e = ev.target.closest('[data-bny]'); if(e){ S.bres = e.dataset.bny; S.bbid = ''; return tegn(true); }
  e = ev.target.closest('[data-bret]'); if(e){ var bp = e.dataset.bret.split('|'); S.bres = bp[0]; S.bbid = bp[1]; return tegn(true); }
  e = ev.target.closest('[data-bluk]'); if(e){ S.bres = ''; S.bbid = ''; return tegn(true); }
  e = ev.target.closest('[data-bgk]'); if(e){ e.disabled = true; db.from('leverandoer_betingelser').update({ status: 'godkendt', sidst_tjekket: T0, tjekket_af: window.MYEMAIL || null, updated_at: new Date().toISOString() }).eq('id', e.dataset.bgk).select('id').then(function(r){ if(r.error || !(r.data || []).length){ e.disabled = false; e.textContent = 'Fejl: ' + (r.error ? r.error.message : 'intet gemt'); return; } D.bet = null; bHent(true); }); return; }
  e = ev.target.closest('[data-bgem]'); if(e){ return bGem(e.closest('[data-bform]')); }
  e = ev.target.closest('[data-dmere]'); if(e){ S.dlim = (S.dlim || 150) + 300; return tegn(true); }
  e = ev.target.closest('[data-rmere]'); if(e){ S.rlim = (S.rlim || 60) + 200; return tegn(true); }
  e = ev.target.closest('[data-aar]'); if(e){ S.aar = +e.dataset.aar; S.aaben = ''; return tegn(true); }
  e = ev.target.closest('[data-vis]'); if(e){ S.vis = e.dataset.vis; return tegn(true); }
  e = ev.target.closest('[data-bkonto]'); if(e){ S.bkonto = e.dataset.bkonto; S.bq = ''; S.bkat = 'alle'; S.bacc = 'alle'; S.bmon = 'alle'; S.busik = false; S.blim = 80; return go('bank'); }
  e = ev.target.closest('[data-fold]'); if(e){ if(e.dataset.fold === 's'){ S.sk = ''; S.smd = null; } else { S.aaben = ''; S.aabenMd = null; } return tegn(true); }
  e = ev.target.closest('[data-smd]'); if(e){ S.smd = S.smd === +e.dataset.smd ? null : +e.dataset.smd; return tegn(true); }
  e = ev.target.closest('[data-skonto]'); if(e){ var hop = e.dataset.hop; S.sk = (S.sk === e.dataset.skonto && !hop) ? '' : e.dataset.skonto; S.smd = null; tegn(true); if(hop){ var m = $('sk-' + S.sk); if(m) m.scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
  e = ev.target.closest('[data-kmd]'); if(e){ S.aabenMd = S.aabenMd === +e.dataset.kmd ? null : +e.dataset.kmd; return tegn(true); }
  e = ev.target.closest('[data-konto]'); if(e){ S.aaben = S.aaben === e.dataset.konto ? '' : e.dataset.konto; S.aabenMd = null; return tegn(true); }
  e = ev.target.closest('[data-act]'); if(e){ var a = e.dataset.act;
    if(a === 'bmere'){ S.blim += 150; return tegn(true); }
    if(a === 'bkontoX'){ S.bkonto = ''; return tegn(true); }
    if(a === 'ukendt'){ S.bkonto = '2770'; S.bq = ''; S.bkat = 'alle'; S.bmon = 'alle'; S.bacc = 'alle'; S.busik = false; return go('bank'); } }
  e = ev.target.closest('[data-mkv]'); if(e){ S.mkv = e.dataset.mkv; S.mlim = 60; return tegn(true); }
  e = ev.target.closest('[data-mkode]'); if(e){ S.mkode = e.dataset.mkode; S.mlim = 60; return tegn(true); }
  e = ev.target.closest('[data-mmere]'); if(e){ S.mlim = (S.mlim || 60) + 200; return tegn(true); }
  e = ev.target.closest('[data-lev]'); if(e){ S.lev = e.dataset.lev; return tegn(true); }
  e = ev.target.closest('[data-bbilag]'); if(e){ S.bbilag = !S.bbilag; S.busik = false; S.blim = 80; return tegn(true); }
  e = ev.target.closest('[data-busik]'); if(e){ S.busik = e.dataset.busik === '1'; S.bbilag = false; S.blim = 80; return tegn(true); }
  e = ev.target.closest('[data-bacc]'); if(e){ S.bacc = e.dataset.bacc; S.blim = 80; return tegn(true); }
  e = ev.target.closest('[data-afk]'); if(e){ S.afk = e.dataset.afk; return tegn(true); }
  /* R1135: interne balancer */
  e = ev.target.closest('[data-ibvis]'); if(e){ S.ibvis = S.ibvis === e.dataset.ibvis ? null : e.dataset.ibvis; S.ibdk = null; return tegn(true); }
  e = ev.target.closest('[data-ibdel]'); if(e){ var li2 = +e.dataset.ibdel; S.ibdk = S.ibdk === e.dataset.ibdk ? null : e.dataset.ibdk; S.ibdi = li2;
    var rr = (D.vbp || []).filter(function(x){ return x.i === li2; }), parts = {};
    rr.forEach(function(x){ var k = x.d || 0; (parts[k] = parts[k] || []).push(x); });
    var pk = Object.keys(parts).map(Number).sort(function(a, b){ return a - b; }), lb = (D.bank.find(function(z){ return z.i === li2; }) || {}) || {};
    var u = [];
    pk.forEach(function(k){ var a = parts[k], ps = a.map(function(x){ return x.person; }).sort().join('+'), pl = { WEN: 'WP', RAS: 'RK', EMI: 'EP', TEAM: 'TEAM', 'EMI+WEN': 'WE50', 'RAS+WEN': 'WR50', 'TEAM+WEN': 'WT50', 'RAS+TEAM': 'RT50' }[ps];
      if(pl) u.push({ tekst: a[0].art || '', tur: a[0].tur || '', plac: pl, beloeb: Math.round(sum(a, function(x){ return x.b; }) * 100) / 100 });
      else a.forEach(function(x){ u.push({ tekst: x.art || '', tur: x.tur || '', plac: { WEN: 'WP', RAS: 'RK', EMI: 'EP', TEAM: 'TEAM' }[x.person] || 'WP', beloeb: x.b }); }); });
    if(!u.length) u.push({ tekst: '', tur: '', plac: 'WP', beloeb: -(lb.dkk || 0) });
    if(u.length === 1) u.push({ tekst: '', tur: u[0].tur, plac: u[0].plac, beloeb: '' });
    S.ibdu[li2] = u; return tegn(true); }
  e = ev.target.closest('[data-ibdadd]'); if(e){ (S.ibdu[S.ibdi] = S.ibdu[S.ibdi] || []).push({ tekst: '', tur: '', plac: 'WP', beloeb: '' }); return tegn(true); }
  e = ev.target.closest('[data-ibdrm]'); if(e){ S.ibdu[S.ibdi].splice(+e.dataset.ibdrm, 1); return tegn(true); }
  e = ev.target.closest('[data-ibdrest]'); if(e){ var uu = S.ibdu[S.ibdi], j2 = +e.dataset.ibdrest, lb2 = (D.bank.find(function(z){ return z.i === S.ibdi; }) || {}) || {}, andre = sum(uu.filter(function(x, j){ return j !== j2; }), function(x){ return +x.beloeb || 0; }); uu[j2].beloeb = Math.round((-(lb2.dkk || 0) - andre) * 100) / 100; uu[j2].val = ''; return tegn(true); }
  e = ev.target.closest('[data-ibdclose]'); if(e){ S.ibdk = null; return tegn(true); }
  e = ev.target.closest('[data-ibdsave]'); if(e){ var uu2 = (S.ibdu[S.ibdi] || []).filter(function(x){ return x.beloeb !== '' && +x.beloeb !== 0; }).map(function(x){ return { tekst: x.tekst || '', tur: x.tur || '', plac: x.plac, beloeb: +x.beloeb }; });
    e.disabled = true; return API.gemDele(S.ibdi, uu2).then(function(fejl){ if(fejl){ toast('Ikke gemt: ' + fejl); e.disabled = false; return; } toast('Opdelingen er gemt — hver del står nu under sin egen rejse.'); S.ibdk = null; tegn(true); }); }
  e = ev.target.closest('[data-ibtp]'); if(e){ if(S.ibpv === 'tabel') S.ibpv = 'tur'; S.ibmo = S.ibmo || {}; S.ibmo['PBL:' + e.dataset.ibtp] = false; tegn(true); var md = $('ibmd'); if(md && md.scrollIntoView) md.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  e = ev.target.closest('[data-ibpv]'); if(e){ S.ibpv = e.dataset.ibpv; return tegn(true); }
  e = ev.target.closest('[data-ibmp]'); if(e){ S.ibmp = e.dataset.ibmp; return tegn(true); }
  e = ev.target.closest('[data-ibmo]'); if(e){ S.ibmo = S.ibmo || {}; S.ibmo[e.dataset.ibmo] = !S.ibmo[e.dataset.ibmo]; return tegn(true); }
  e = ev.target.closest('[data-ibgraf]'); if(e){ S.ibgraf = e.dataset.ibgraf; return tegn(true); }
  e = ev.target.closest('[data-ibmod]'); if(e){ S.ibmod = e.dataset.ibmod; return tegn(true); }
  e = ev.target.closest('[data-ibf]'); if(e){ S.ibf = e.dataset.ibf; return tegn(true); }
  e = ev.target.closest('[data-ibtg]'); if(e){ S.ibaab = S.ibaab || {}; S.ibaab[e.dataset.ibtg] = !S.ibaab[e.dataset.ibtg]; return tegn(true); }
  e = ev.target.closest('[data-iballe]'); if(e){ var ja = e.dataset.iballe === '1'; S.ibaab = {}; if(ja){ (D.vbp || []).forEach(function(x){ S.ibaab[x.tur || 'Uden rejse'] = true; }); ['Januar','Februar','Marts','April','Maj','Juni','Juli','August','September','Oktober','November','December'].concat(['Driftsudgifter (firmaets)']).forEach(function(n){ S.ibaab[n] = true; }); } return tegn(true); }
  e = ev.target.closest('[data-ibgv]'); if(e){ S.ibgv = e.dataset.ibgv; return tegn(true); }
    e = ev.target.closest('[data-luk]'); if(e){ var x = D.afk.find(function(q){ return q.id === e.dataset.luk; }), ta = INDRE.querySelector('[data-svar="' + x.id + '"]');
    var gl = { status: x.status, svar: x.svar }; if(x.status === 'aaben'){ if(!ta.value.trim()) return toast('Skriv, hvordan punktet blev afklaret, før du lukker det.'); x.svar = ta.value.trim(); x.status = 'lukket'; } else x.status = 'aaben'; tegn(true); return API.gemAfk(x).then(function(fejl){ if(fejl){ x.status = gl.status; x.svar = gl.svar; tegn(true); toast('Ikke gemt: ' + fejl); } else toast(x.status === 'lukket' ? 'Lukket og gemt.' : 'Åbnet igen.'); }); }
  e = ev.target.closest('[data-rejse]'); if(e) return API.rejse(e.dataset.rejse) || toast('Rejsen ' + e.dataset.rejse + ' findes ikke i Panda endnu.');
});
INDRE.addEventListener('change', function(ev){
  var e = ev.target;
  if(e.dataset.dreg != null){ var x = D.dol[+e.dataset.dreg]; if(!x) return; var fr = { r: x.registreret, a: x.registreret_af, t: x.registreret_at }, ja = e.checked;
    x.registreret = ja; x.registreret_af = ja ? hvem() : null; x.registreret_at = ja ? new Date().toISOString() : null; tegn(true);
    return API.gemDolphin(x, ja).then(function(fejl){ if(fejl){ x.registreret = fr.r; x.registreret_af = fr.a; x.registreret_at = fr.t; tegn(true); toast('Ikke gemt: ' + fejl); } else toast(ja ? x.ref_no + ' er krydset af — den tjekkes mod næste Dolphin-rapport.' : x.ref_no + ' er sat tilbage på listen.'); }); }
  if(e.dataset.ibdf != null){ var f = e.dataset.ibdf.split(':'), u = (S.ibdu[S.ibdi] || []), x = u[+f[0]]; if(!x) return;
    var tal2 = function(v){ v = String(v).replace(/\s/g, '').replace(/\./g, '').replace(',', '.'); return v === '' ? '' : +v; };
    if(f[1] === 'beloeb'){ x.beloeb = tal2(e.value); x.val = ''; }
    else if(f[1] === 'val'){ var lk = (D.bank.find(function(z){ return z.i === S.ibdi; }) || {}) || {}, kurs = lk.b ? Math.abs(lk.dkk / lk.b) : 0; x.val = tal2(e.value); x.beloeb = x.val === '' ? '' : Math.round(x.val * kurs * 100) / 100; }
    else x[f[1]] = e.value;
    return tegn(true); }
  if(e.dataset.ibplac != null || e.dataset.ibart != null || e.dataset.ibtur != null){
    var kk = String(e.dataset.ibplac || e.dataset.ibart || e.dataset.ibtur).split(':'), li = +kk[0], dl = kk[1] ? +kk[1] : null, har = (D.vbp || []).some(function(x){ return x.i === li; });
    var pl = e.dataset.ibplac != null ? e.value : null, tu = e.dataset.ibtur != null ? e.value.trim() : null, ar = e.dataset.ibart != null ? e.value.trim() : null;
    if(pl === null && !har){ toast('Vælg først en placering for linjen — så gemmes teksten og rejsen med.'); return; }
    if(pl === '' || pl === 'ANDET') return;
    if(pl !== null && !har){ var rw = e.closest('.ibr'); if(rw){ var a1 = rw.querySelector('[data-ibart]'), t1 = rw.querySelector('[data-ibtur]'); ar = a1 ? a1.value.trim() : null; tu = t1 ? t1.value.trim() : null; } }
    e.disabled = true;
    return API.gemPlacering(li, pl, tu, ar, dl).then(function(fejl){ e.disabled = false; if(fejl){ toast('Ikke gemt: ' + fejl); return tegn(true); } toast(pl === 'DRIFT' ? 'Sat til drift: udgiften er taget ud af balancen og står nu under Drift nederst.' : pl ? 'Placeringen er gemt, og balancen er regnet om.' : 'Gemt.'); tegn(true); }); }
  if(e.dataset.rdato != null){ if(e.value){ S.rdato = e.value; S.rlim = 60; tegn(true); } return; }
  if(e.dataset.vp != null){ S.vpst[e.dataset.vp] = e.value; toast('Status er kun markeret på din skærm — den gemmes ikke endnu.'); return tegn(true); }
  if(e.dataset.bf){ var l = D.bank.find(function(x){ return x.i === +e.dataset.i; }), bf = e.dataset.bf, foer = l[bf], ny = e.value.trim() || null; if((foer || null) === ny) return; if(bf === 'kat' && !KAT[ny]){ e.value = foer; return; } l[bf] = ny; l.ret = true; MODEL = {}; KT = null; OVR = {}; VEKS = {}; D._bk = null; tegn(true); return API.gemLinje(l, bf, ny).then(function(fejl){ if(fejl){ l[bf] = foer; MODEL = {}; KT = null; OVR = {}; VEKS = {}; D._bk = null; tegn(true); toast('Rettelsen blev ikke gemt: ' + fejl); } else toast('Gemt.'); }); }
  var m = { levval: 'levVal', bacc: 'bacc', bkat: 'bkat', bmon: 'bmon' }[e.id]; if(m){ S[m] = e.value; S.blim = 80; return tegn(true); }
});
var sog = 0;
INDRE.addEventListener('input', function(ev){ var e = ev.target; if(e.id === 'ibq'){ S.ibq = e.value; clearTimeout(sog); sog = setTimeout(function(){ tegn(true); var n = $('ibq'); if(n){ n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch(_){} } }, 240); return; } if(e.id !== 'bq') return; S.bq = e.value; S.blim = 80;
  clearTimeout(sog); sog = setTimeout(function(){ tegn(true); var n = $('bq'); if(n){ n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch(_){} } }, 240); });


$('dato').textContent = API.datoTekst;
if(!TEGN[S.p]) S.p = 'overblik';
tegn();
return { tegn: tegn, S: S };

}

/* ═══ SKAL: Pandas menu + scene, som Sales og Dashboard ═══ */
function sikrDokument(){
  if(!document.getElementById('ok-dok')){ const s = document.createElement('style'); s.id = 'ok-dok'; s.textContent = STIL_DOK; document.head.appendChild(s); }
  if(!document.getElementById('m8-skrift') && typeof M8_SKRIFT_URL !== 'undefined'){
    const l = document.createElement('link'); l.id = 'm8-skrift'; l.rel = 'stylesheet'; l.href = M8_SKRIFT_URL; document.head.appendChild(l); }
}
function skal(){
  const side = (typeof D8_SKAL !== 'undefined' && D8_SKAL.indexOf('<div class="scene">') > 0)
    ? D8_SKAL.slice(0, D8_SKAL.indexOf('<div class="scene">')).replace(' class="on"', '') : '<div class="m8html"><div class="m8body">';
  return side + '<div class="scene okscene"><div id="okhost"></div></div></div></div>';
}
function menu(){
  const rigtige = [...document.querySelectorAll('#nav button[data-v]')];
  ROD.querySelectorAll('#nav button[data-v]').forEach(b => {
    const r = rigtige.find(x => x.dataset.v === b.dataset.v);
    if(!r){ b.hidden = true; return; }
    b.hidden = r.style.display === 'none';
    b.classList.toggle('on', b.dataset.v === 'finance');
    if(b.dataset.v === 'finance') b.setAttribute('aria-current', 'page');
  });
  const f = ROD.getElementById('d8fod'); if(!f) return;
  f.innerHTML = '<b>' + esc(window.MYFULLNAME || window.MYNAME || '') + '</b><br>' + esc(window.MYEMAIL || '') + '<br>'
    + '<a href="#" data-d8="kodeord">Skift kodeord</a> · <a href="#" data-d8="logud">Log ud</a><br>Panda · ' + esc(typeof APP_VERSION !== 'undefined' ? APP_VERSION : '') + ' · ' + VERSION;
}
function klikSkal(ev){
  const nav = ev.target.closest && ev.target.closest('#nav button[data-v]');
  if(nav){ const r = document.querySelector('#nav button[data-v="' + nav.dataset.v + '"]'); if(r) r.click(); return; }
  const fod = ev.target.closest && ev.target.closest('[data-d8]');
  if(fod){ ev.preventDefault(); const h = fod.dataset.d8;
    if(h === 'logud') return db.auth.signOut();
    if(h === 'kodeord') return (typeof changePassword === 'function') && changePassword(); }
}
function klikIndre(ev){
  const g = ev.target.closest('[data-gl]'); if(!g) return;
  const f = g.dataset.gl; luk(); if(typeof window[f] === 'function') window[f]();
}
function luk(){
  if(OBS){ OBS.disconnect(); OBS = null; }
  if(APP && APP.S) GEMT_S = APP.S;
  if(VAERT){ VAERT.remove(); VAERT = null; ROD = null; INDRE = null; APP = null; }
  document.body.classList.remove('ok-paa');
  LAESER = false;
}
function vent(){
  if(!VAERT){
    sikrDokument();
    VAERT = document.createElement('div'); VAERT.id = 'ok-vaert';
    ROD = VAERT.attachShadow({ mode: 'open' });
    const grund = (typeof M8_GRUND !== 'undefined' ? M8_GRUND : '') + '\n' + (typeof D8_STIL !== 'undefined' ? D8_STIL : '');
    ROD.innerHTML = '<style>' + grund + '\n' + STIL_SKAL + '</style>' + skal();
    document.body.appendChild(VAERT);
    ROD.addEventListener('click', klikSkal);
    INDRE = ROD.getElementById('okhost').attachShadow({ mode: 'open' });
    INDRE.innerHTML = '<style>' + STIL + '</style>' + HTML;
    INDRE.addEventListener('click', klikIndre);
    /* lukkes, når Panda viser en anden side i #app */
    OBS = new MutationObserver(() => { if(window.__view !== 'finance' || (!LAESER && !document.getElementById('resmark'))) luk(); });
    OBS.observe(document.getElementById('app'), { childList: true });
    menu();
  }
  LAESER = true;
  document.body.classList.add('ok-paa');
}
const UGE = ['Søndag','Mandag','Tirsdag','Onsdag','Torsdag','Fredag','Lørdag'], MND = ['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
async function aabn(){
  if(window.__view !== 'finance'){ luk(); return; }
  if(!VAERT) vent();
  await hent();
  if(!ROD) return;
  LAESER = false;
  const k = document.getElementById('resfejl'); if(k) k.textContent = '';
  const nu = new Date(), p2 = n => String(n).padStart(2, '0');
  APP = start(INDRE, D, {
    S: GEMT_S, idag: nu.getFullYear() + '-' + p2(nu.getMonth() + 1) + '-' + p2(nu.getDate()),
    datoTekst: UGE[nu.getDay()] + ' ' + nu.getDate() + '. ' + MND[nu.getMonth()] + ' · Økonomi',
    sk: () => ROD && ROD.querySelector('.m8html'),
    gemLinje, gemAfk, gemDolphin,
    /* R1135: placering, rejse og tekst pr. udgift — alle personrækker for linjen skrives samlet i databasen */
    gemPlacering: async (linje, plac, tur, art, del) => {
      const r = await db.rpc('vk_intern_placer', { p_aar: AAR, p_linje: linje, p_plac: plac || null, p_tur: tur || null, p_art: art || null, p_del: del || null });
      if(r.error) return r.error.message;
      const v = await db.from('vk_bank_person').select('linje_nr,del_nr,person,andel,beloeb_dkk,gruppe,art,tur').eq('aar', AAR).order('linje_nr');
      if(v.error) return 'gemt, men siden kunne ikke hente de nye tal: ' + v.error.message;
      D.bank.forEach(l => { if(l.i === linje && plac && !del) l.p = plac === 'DRIFT' ? 'DRIFT' : (l.p === 'DRIFT' ? null : l.p); });
      D.vbp = (v.data || []).map(x => ({ i: x.linje_nr, person: x.person, andel: tal(x.andel), b: +x.beloeb_dkk || 0, gruppe: x.gruppe || '', art: x.art || '', tur: x.tur || '', d: x.del_nr || 0 }));
      return null;
    },
    /* R1135: én bankbetaling delt i flere poster med hver sin tekst, rejse og placering */
    gemDele: async (linje, dele) => {
      const r = await db.rpc('vk_intern_del', { p_aar: AAR, p_linje: linje, p_dele: dele });
      if(r.error) return r.error.message;
      const v = await db.from('vk_bank_person').select('linje_nr,del_nr,person,andel,beloeb_dkk,gruppe,art,tur').eq('aar', AAR).order('linje_nr');
      if(v.error) return 'gemt, men siden kunne ikke hente de nye tal: ' + v.error.message;
      D.bank.forEach(l => { if(l.i === linje && l.p === 'DRIFT') l.p = null; });
      D.vbp = (v.data || []).map(x => ({ i: x.linje_nr, person: x.person, andel: tal(x.andel), b: +x.beloeb_dkk || 0, gruppe: x.gruppe || '', art: x.art || '', tur: x.tur || '', d: x.del_nr || 0 }));
      return null;
    },
    rejse: ref => { const x = D.rejser.find(q => q.ref_no === ref); if(!x || !x.trip_id || typeof viewTrip !== 'function') return false; const id = x.trip_id; luk(); viewTrip(id); return true; }
  });
}

return { version: VERSION, vent, aabn, luk, _byg: byg, _data: () => D, _app: () => APP };
})();
