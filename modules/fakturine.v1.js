/* Fakturine (Wendie 13.12.2026): «ved nye priser skal jeg have en notifikation i Panda – på dashboardet med en kort forklaring
   og mulighed for at godkende den nye pris lige der.» Kortene kommer fra bilag_godkendelser (lavet af Fakturine ud fra
   leverandørens faktura/proforma). Godkend/Afvis kører bilag_godkendelse_beslut() i maldivia-core – intet ændres uden et klik. */
window.PandaFakturine = (function(){
  var VERSION = 'fakturine v1.0', DATA = null, HENTER = false, SIDST = 0, FEJL = {}, VALG = {};
  var CSS = '#fk-kort{margin:0 0 28px}#fk-kort .fkh{display:flex;align-items:baseline;gap:12px;margin-bottom:10px}#fk-kort h3{margin:0;font:700 18px "Inter Tight",sans-serif;color:#fff;letter-spacing:-.02em}'
    + '#fk-kort .n{font:800 18px "Inter Tight",sans-serif;color:#F2C46B}#fk-kort .fkr{border-top:1px solid rgba(255,255,255,.07);padding:14px 2px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 18px;align-items:center}'
    + '#fk-kort .fkr:first-of-type{border-top:0}#fk-kort b.t{display:block;font:600 15px/1.3 Inter,sans-serif;color:#fff}#fk-kort .s{display:block;font:500 13px/1.45 Inter,sans-serif;color:#C3C3D4}'
    + '#fk-kort .v{font:600 13px/1.5 Inter,sans-serif;color:#E9E7FF}#fk-kort .v em{font-style:normal;color:#F2C46B}#fk-kort .v s{color:#9696AC}#fk-kort .ak{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}'
    + '#fk-kort button{height:36px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:transparent;color:#fff;font:600 13px Inter,sans-serif;cursor:pointer}'
    + '#fk-kort button.ja{background:#fff;color:#0B0B10;border-color:#fff}#fk-kort button:disabled{opacity:.5;cursor:wait}#fk-kort a{color:#B9A8FF}#fk-kort .fejl{color:#FF8A94;font:600 12.5px Inter,sans-serif}'
    + '#fk-kort label{font:500 13px Inter,sans-serif;color:#E9E7FF;margin-right:14px;cursor:pointer}@media (max-width:760px){#fk-kort .fkr{grid-template-columns:minmax(0,1fr)}#fk-kort .ak{justify-content:flex-start}}';
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function d(s){ return s ? s.slice(8,10) + '.' + s.slice(5,7) + '.' + s.slice(0,4) : '–'; }
  function n2(x){ return x == null ? '–' : (+x).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hent(){ if(HENTER || typeof db === 'undefined') return; HENTER = true;
    db.from('bilag_godkendelser').select('*').eq('status', 'afventer').order('created_at').then(function(r){ HENTER = false; SIDST = Date.now();
      DATA = r.error ? [] : (r.data || []); tegn(); }, function(){ HENTER = false; SIDST = Date.now(); }); }
  function raekke(g){
    var titel = g.type === 'uplaceret' && !g.kunde ? 'Uplaceret bilag' + (g.ref_no ? ' · ' + g.ref_no : '') : [g.ref_no, g.kunde, g.ydelse].filter(Boolean).join(' · ') || 'Leverandørbilag';
    var lin = [];
    if(g.type === 'pris' || g.type === 'pris_og_frist'){ var diff = (+g.ny_beloeb || 0) - (+g.gammel_beloeb || 0);
      lin.push('Pris: <s>' + n2(g.gammel_beloeb) + '</s> → <em>' + n2(g.ny_beloeb) + ' ' + esc(g.valuta || '') + '</em> (' + (diff > 0 ? '+' : '') + n2(diff) + ')'); }
    if(g.type === 'frist' || g.type === 'pris_og_frist' || g.type === 'ny_frist'){
      var to = g.frist_faktura && g.frist_kontrakt && g.frist_faktura !== g.frist_kontrakt;
      if(to){ var v = VALG[g.id] || g.frist_faktura;
        lin.push('Frist i Panda: ' + d(g.gammel_frist) + ' · vælg: <label><input type="radio" name="fk' + g.id + '" data-fkv="' + g.id + '" value="' + g.frist_faktura + '"' + (v === g.frist_faktura ? ' checked' : '') + '> fakturaen ' + d(g.frist_faktura) + '</label>'
          + '<label><input type="radio" name="fk' + g.id + '" data-fkv="' + g.id + '" value="' + g.frist_kontrakt + '"' + (v === g.frist_kontrakt ? ' checked' : '') + '> kontrakten ' + d(g.frist_kontrakt) + '</label>'); }
      else lin.push('Frist: <s>' + d(g.gammel_frist) + '</s> → <em>' + d(g.frist_faktura || g.frist_kontrakt) + '</em> (' + (g.frist_faktura ? 'fakturaen' : 'kontrakten') + ')'); }
    if(g.type === 'uplaceret' && g.ny_beloeb != null) lin.push('Bilagets beløb: <em>' + n2(g.ny_beloeb) + ' ' + esc(g.valuta || '') + '</em>' + (g.frist_faktura ? ' · frist ' + d(g.frist_faktura) : ''));
    var link = /^https:\/\//.test(g.bilag_link || '') ? ' · <a href="' + esc(g.bilag_link) + '" target="_blank" rel="noopener">Se bilaget</a>' : '';
    var knap = g.type === 'uplaceret' ? '<button data-fkb="' + g.id + '" data-ja="0">Set – luk</button>'
      : '<button class="ja" data-fkb="' + g.id + '" data-ja="1">Godkend</button><button data-fkb="' + g.id + '" data-ja="0">Afvis</button>';
    return '<div class="fkr"><div><b class="t">' + esc(titel) + '</b><span class="s">' + esc(g.leverandoer || '') + ' · ' + esc(g.forklaring || '') + link + '</span>'
      + lin.map(function(x){ return '<div class="v">' + x + '</div>'; }).join('') + (FEJL[g.id] ? '<div class="fejl">' + esc(FEJL[g.id]) + '</div>' : '') + '</div><div class="ak">' + knap + '</div></div>'; }
  function html(){ return '<div class="fkh"><h3>Leverandørbilag</h3><span class="n">' + DATA.length + '</span><span class="s" style="margin-left:auto">Fakturine · priser og frister fra fakturaer og proformaer</span></div>' + DATA.map(raekke).join(''); }
  function vaert(){ var v = document.getElementById('pd-vaert'); return v && window.__view === 'dash' ? v.querySelector('.main .wrap') : null; }
  function tegn(){ var w = vaert(), k = document.getElementById('fk-kort');
    if(!w || !DATA || !DATA.length){ if(k) k.remove(); return; }
    if(!k || k.parentNode !== w){ if(k) k.remove(); k = document.createElement('section'); k.id = 'fk-kort'; k.className = 'surf';
      var top = w.querySelector('.top'); if(top && top.nextSibling) w.insertBefore(k, top.nextSibling); else w.insertBefore(k, w.firstChild); }
    var h = html(); if(k.__h !== h){ k.innerHTML = h; k.__h = h; } }
  async function beslut(id, ja, knap){
    var g = (DATA || []).filter(function(x){ return x.id === id; })[0]; if(!g) return;
    var frist = (g.frist_faktura && g.frist_kontrakt && g.frist_faktura !== g.frist_kontrakt) ? (VALG[id] || g.frist_faktura) : null;
    knap.closest('.ak').querySelectorAll('button').forEach(function(b){ b.disabled = true; });
    var r = await db.rpc('bilag_godkendelse_beslut', { p_id: id, p_godkend: ja, p_frist: frist });
    if(r.error){ FEJL[id] = r.error.message; knap.closest('.ak').querySelectorAll('button').forEach(function(b){ b.disabled = false; }); var k = document.getElementById('fk-kort'); if(k) k.__h = ''; tegn(); return; }
    delete FEJL[id]; DATA = DATA.filter(function(x){ return x.id !== id; }); tegn(); }
  function init(){
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    document.addEventListener('click', function(ev){ var b = ev.target.closest && ev.target.closest('#fk-kort [data-fkb]'); if(b){ ev.preventDefault(); beslut(b.dataset.fkb, b.dataset.ja === '1', b); } });
    document.addEventListener('change', function(ev){ var r = ev.target.closest && ev.target.closest('#fk-kort [data-fkv]'); if(r) VALG[r.dataset.fkv] = r.value; });
    setInterval(function(){ if(window.__view !== 'dash') return; if(!DATA || Date.now() - SIDST > 120000) hent(); tegn(); }, 1500);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { VERSION: VERSION, hent: hent };
})();
