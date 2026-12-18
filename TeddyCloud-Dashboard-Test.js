// SPDX-FileCopyrightText: 2026 Mirko HD 1999 (https://github.com/mirkohd1999)
// SPDX-License-Identifier: GPL-2.0-only
// Experimental separate test dashboard. Requires the existing TeddyCloud card resource.
(() => {
  const TAG = 'teddycloud-dashboard-dev';
  if (customElements.get(TAG)) return;
  const PLAYER = 'teddycloud-homeassistant-card';
  const LIBRARY = 'teddycloud-tonie-library-card';
  const LIGHT = 'teddycloud-room-light-card';
  const tabs = [
    ['player','Player','Player','mdi:music-circle-outline'],
    ['library','Bibliothek','Library','mdi:bookshelf'],
    ['overview','Übersicht','Overview','mdi:view-dashboard-outline'],
    ['settings','Einstellungen','Settings','mdi:tune-variant']
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const color = a => /^#[0-9a-f]{6}$/i.test(a?.box_color || '') ? a.box_color : '#8274bd';
  // Uses the same local box photographs already provided by the installed integration.
  const boxModels = {red:'#e53935',green:'#9eae22',blue:'#65b7da',pink:'#ee508c',purple:'#a52b78',grey:'#808080'};
  function boxModel(a) {
    if (a?.box_model==='disney'||Object.hasOwn(boxModels,a?.box_model)) return a.box_model;
    const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const target=rgb(color(a));
    const distance = key => rgb(boxModels[key]).reduce((sum,v,i)=>sum+(v-target[i])**2,0);
    return Object.keys(boxModels).reduce((best,key)=>distance(key)<distance(best)?key:best,'red');
  }
  const mdi = name => '<ha-icon icon="'+name+'" aria-hidden="true"></ha-icon>';
  class TeddyCloudDashboard extends HTMLElement {
    constructor() {
      super(); this.attachShadow({mode:'open'}); this.tab='player'; this.selected='';
      this.shadowRoot.innerHTML = `<style>
        :host{display:block;color:var(--primary-text-color,#20242b);container-type:inline-size;font:inherit;--surface:var(--ha-card-background,var(--card-background-color,#fff));--ink:var(--primary-text-color,#20242b);--muted:var(--secondary-text-color,#6d7580);--accent:var(--primary-color,#168cbe);--line:color-mix(in srgb,var(--ink) 12%,transparent);--soft:color-mix(in srgb,var(--ink) 4%,var(--surface));--radius:18px}
        *{box-sizing:border-box}[hidden]{display:none!important}
        .shell{max-width:1160px;margin:0 auto;padding:clamp(14px,2.1cqw,30px);min-width:0}
        header{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:18px;padding:24px clamp(18px,3cqw,36px);border:1px solid var(--line);border-radius:24px;background:radial-gradient(ellipse at 92% 10%,color-mix(in srgb,var(--accent) 17%,transparent),transparent 62%),var(--surface);position:relative}
        .brand{display:flex;align-items:center;gap:16px;min-width:0}.brand-icon{width:58px;height:58px;flex:none;display:grid;place-items:center;border-radius:20px;background:color-mix(in srgb,var(--accent) 15%,var(--surface));color:var(--accent)}.brand-icon ha-icon{--mdc-icon-size:33px}
        h1{font-size:clamp(24px,3cqw,32px);line-height:1.13;margin:0;font-weight:750;letter-spacing:-.7px}.test-label{display:inline-block;font-size:10px;font-weight:750;letter-spacing:.8px;color:var(--muted);margin-left:7px;vertical-align:middle}.subtitle{font-size:13px;color:var(--muted);margin-top:5px}
        .select-wrap{display:grid;gap:5px;font-size:12px;color:var(--muted);font-weight:550;min-width:min(200px,100%);max-width:100%}select,button{font:inherit;color:inherit}select{width:100%;min-height:44px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--surface);color:var(--ink)}
        nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;background:var(--surface);padding:6px;border:1px solid var(--line);border-radius:17px;margin-bottom:27px}
        nav button{border:0;background:transparent;border-radius:11px;display:flex;align-items:center;justify-content:center;gap:9px;padding:12px 7px;min-height:50px;cursor:pointer;font-size:14px;font-weight:600;white-space:nowrap;color:var(--muted);transition:background .16s,color .16s}nav button ha-icon{--mdc-icon-size:22px;flex:none}nav button[aria-current=page]{background:color-mix(in srgb,var(--accent) 15%,var(--surface));color:var(--ink);box-shadow:inset 0 -2px 0 var(--accent)}nav button[aria-current=page] ha-icon{color:var(--accent)}nav button:hover:not([aria-current=page]){background:var(--soft);color:var(--ink)}
        button:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
        h2{font-size:22px;line-height:1.25;margin:0 0 15px;font-weight:730;letter-spacing:-.35px}.section-title{font-size:17px;margin:24px 0 12px;font-weight:700}
        .summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-bottom:6px}
        .metric{display:flex;align-items:center;gap:13px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:18px;min-width:0}.metric-icon{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:15px;background:color-mix(in srgb,var(--metric-color,var(--accent)) 14%,var(--surface));color:var(--metric-color,var(--accent))}.metric-icon ha-icon{--mdc-icon-size:25px}.metric small{display:block;font-size:12px;color:var(--muted);margin-bottom:4px;line-height:1.2}.metric strong{font-size:28px;line-height:1.1;font-weight:730;font-variant-numeric:tabular-nums}
        .box-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:15px;margin-bottom:20px}
        .box-tile{position:relative;display:grid;grid-template-rows:auto auto 1fr auto;min-width:0;text-align:left;border:1px solid var(--line);border-radius:22px;overflow:hidden;padding:0;background:var(--surface);cursor:pointer;transition:box-shadow .16s,border-color .16s;min-height:275px;box-shadow:none}
        .box-tile:hover{border-color:color-mix(in srgb,var(--box-color) 75%,var(--line));box-shadow:0 6px 20px #0000000d}
        .tile-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 16px 0;min-width:0}
        .status{font-size:11px;font-weight:650;display:inline-flex;align-items:center;gap:5px;border-radius:20px;padding:5px 9px;background:var(--soft);color:var(--muted);white-space:nowrap}.status:before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}.status[data-state=online],.status[data-state=playing]{color:var(--success-color,#329568);background:color-mix(in srgb,var(--success-color,#329568) 12%,var(--surface))}.status[data-state=offline]{color:var(--muted)}
        .tile-color{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);min-width:0}.dot{width:9px;height:9px;border-radius:50%;background:var(--box-color);flex:none}
        .box-art{margin:10px 12px 0;height:150px;display:grid;place-items:center;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--box-color) 19%,transparent),transparent 70%);position:relative}.box-art img{height:100%;max-width:100%;object-fit:contain;display:block;filter:drop-shadow(0 6px 9px #00000015);position:absolute}.box-art ha-icon{--mdc-icon-size:75px;color:var(--box-color)}
        .tile-body{padding:9px 16px 14px;min-width:0;display:grid;align-content:start;gap:6px}.box-name{font-size:19px;font-weight:720;line-height:1.2;overflow-wrap:anywhere}.track{display:flex;gap:7px;align-items:flex-start;color:var(--muted);font-size:13px;line-height:1.45;min-width:0}.track ha-icon{--mdc-icon-size:17px;flex:none;margin-top:1px}.track span{overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .tile-footer{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);font-size:13px;font-weight:650;padding:11px 16px;color:var(--ink);gap:8px}.tile-footer ha-icon{--mdc-icon-size:20px;color:var(--accent)}
        .detail-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:15px;align-items:start}.section-card{min-width:0;display:grid;gap:8px;align-content:start}.section-card h3{margin:0 0 2px;font-size:15px;font-weight:650;color:var(--muted);display:flex;align-items:center;gap:7px}.section-card h3 ha-icon{--mdc-icon-size:19px;color:var(--accent)}.stack{display:grid;gap:15px;min-width:0;max-width:780px}.empty{padding:22px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface);color:var(--muted);line-height:1.5}
        @container(max-width:680px){.shell{padding:12px}header{padding:18px;gap:12px;border-radius:19px}.brand{gap:11px}.brand-icon{width:46px;height:46px;border-radius:15px}.brand-icon ha-icon{--mdc-icon-size:26px}nav{margin-bottom:20px;gap:3px;padding:5px}nav button{flex-direction:column;gap:4px;font-size:11px;padding:8px 2px;white-space:normal;min-height:54px}.detail-grid{grid-template-columns:1fr}.metric{padding:12px;gap:7px;align-items:flex-start;flex-direction:column}.metric-icon{width:32px;height:32px;border-radius:11px}.metric-icon ha-icon{--mdc-icon-size:19px}.metric small{font-size:11px}.metric strong{font-size:23px}.summary{gap:8px}.box-grid{gap:11px}.box-art{height:145px}}
        @container(max-width:350px){.shell{padding:8px}header{padding:13px}nav{gap:1px;padding:3px}nav button{font-size:10px}.summary{gap:5px}.metric{padding:9px}.brand-icon{width:38px;height:38px}.test-label{font-size:9px}}
        @media(prefers-reduced-motion:reduce){*{transition:none!important}}
      </style><section class="shell"><header><div class="brand"><div class="brand-icon" aria-hidden="true"><ha-icon icon="mdi:teddy-bear"></ha-icon></div><div><h1>TeddyCloud <span class="test-label">TEST</span></h1><div class="subtitle"></div></div></div><label class="select-wrap"><span></span><select id="box"></select></label></header><nav aria-label="Dashboard"></nav><main></main></section>`;
      this.shadowRoot.querySelector('nav').addEventListener('click', e => {
        const btn = e.target.closest('button[data-tab]'); if(btn){this.tab=btn.dataset.tab;this.update();}
      });
      this.shadowRoot.querySelector('select').addEventListener('change', e => {this.selected=e.target.value;this.update();});
      this.shadowRoot.querySelector('main').addEventListener('click', e => {
        const btn=e.target.closest('button[data-box]');if(btn){this.selected=btn.dataset.box;this.tab='player';this.update();}
      });
    }
    setConfig(config) {
      if(config.entities !== undefined && (!Array.isArray(config.entities) || config.entities.some(x=>typeof x!=='string'||!x.startsWith('media_player.')))) throw new Error('entities must contain media_player entity IDs');
      this.config={...config};this.update();
    }
    set hass(hass) {this._hass=hass;this.update();}
    connectedCallback() {Promise.all([PLAYER,LIBRARY,LIGHT].map(tag=>customElements.whenDefined(tag))).then(()=>{if(this.isConnected){this.signature=null;this.update();}});this.update();}
    getCardSize(){return 10;}
    static getStubConfig(){return {};}
    get german(){return (this._hass?.locale?.language||this._hass?.language||'de').startsWith('de');}
    t(de,en){return this.german?de:en;}
    boxes(){
      const states=this._hass?.states||{};
      if(this.config?.entities) return [...new Set(this.config.entities)].map(id=>[id,states[id]||{state:'unavailable',attributes:{friendly_name:id}}]);
      return Object.entries(states).filter(([id,s])=>id.startsWith('media_player.')&&(Object.hasOwn(s.attributes||{},'box_color')||Object.hasOwn(s.attributes||{},'content_audio_id')||Object.hasOwn(s.attributes||{},'figure_present')&&Object.hasOwn(s.attributes||{},'box_online')));
    }
    name(id,state){return (state.attributes?.friendly_name||id).replace(/ Now Playing$/i,'');}
    online(s){return !['unavailable','unknown'].includes(s.state)&&s.attributes?.box_online!==false;}
    track(state) {
      const a=state.attributes||{};
      if(!this.online(state))return this.t('Toniebox nicht erreichbar','Toniebox unavailable');
      if(a.figure_present===false)return this.t('Keine Figur aufgestellt','No figure placed');
      if(a.media_title_is_fallback)return this.t('Unbekannter Tonie','Unknown Tonie');
      return a.media_title||this.t('Noch keine Titelinformationen','No title information');
    }
    tileStatus(state) {
      if(!this.online(state))return ['offline',this.t('Offline','Offline')];
      return state.state==='playing'?['playing',this.t('Spielt','Playing')]:['online',this.t('Online','Online')];
    }
    tile(id,state){
      const b=document.createElement('button');b.type='button';b.className='box-tile';b.dataset.box=id;
      b.style.setProperty('--box-color',color(state.attributes));
      b.innerHTML=`<div class="tile-head"><span class="tile-color"><i class="dot"></i>Toniebox</span><span class="status"></span></div>
        <div class="box-art">${mdi('mdi:teddy-bear')}<img src="/teddycloud-homeassistant/boxes/${boxModel(state.attributes)}.png" alt="" loading="lazy"></div>
        <div class="tile-body"><strong class="box-name">${esc(this.name(id,state))}</strong><div class="track">${mdi('mdi:music-note')}<span></span></div></div>
        <div class="tile-footer"><span>${this.t('Player öffnen','Open player')}</span>${mdi('mdi:chevron-right')}</div>`;
      const image=b.querySelector('img');image.addEventListener('load',()=>{b.querySelector('.box-art ha-icon').hidden=true;});
      image.addEventListener('error',()=>{image.hidden=true;b.querySelector('.box-art ha-icon').hidden=false;});if(image.complete){image.hidden=!image.naturalWidth;b.querySelector('.box-art ha-icon').hidden=!!image.naturalWidth;}
      this.updateTile(b,state);
      return b;
    }
    updateTile(tile,state){
      const [kind,label]=this.tileStatus(state),status=tile.querySelector('.status');
      status.dataset.state=kind;status.textContent=label;tile.querySelector('.track span').textContent=this.track(state);
    }
    section(parent,label,icon){
      const section=document.createElement('section');section.className='section-card';
      const title=document.createElement('h3');title.innerHTML=mdi(icon);title.append(document.createTextNode(label));section.append(title);parent.append(section);return section;
    }
    make(tag, config, parent){
      if(!customElements.get(tag)){const message=document.createElement('div');message.className='empty';message.textContent=this.t('TeddyCloud-Kartenressource fehlt oder lädt noch.','TeddyCloud card resource missing or loading.');parent.append(message);return;}
      const card=document.createElement(tag);card.setConfig(config);card.hass=this._hass;parent.append(card);
    }
    update(){
      if(!this.config||!this._hass)return;
      const boxes=this.boxes(), q=s=>this.shadowRoot.querySelector(s), main=q('main');
      if(!boxes.some(([id])=>id===this.selected))this.selected=boxes[0]?.[0]||'';
      const nav=q('nav');const navKey=this.german+'|'+this.tab;
      if(this.navKey!==navKey){nav.innerHTML=tabs.map(([id,de,en,icon])=>`<button data-tab="${id}" ${this.tab===id?'aria-current="page"':''}>${mdi(icon)}<span>${this.t(de,en)}</span></button>`).join('');this.navKey=navKey;}
      q('.subtitle').textContent=this.t('Toniebox-Dashboard','Toniebox dashboard');
      q('.select-wrap span').textContent=this.t('Toniebox auswählen','Select Toniebox');q('.select-wrap').hidden=['overview','library'].includes(this.tab);const sel=q('select');sel.disabled=!boxes.length;
      const opts=boxes.map(([id,s])=>`<option value="${esc(id)}">${esc(this.name(id,s))}</option>`).join('')||'<option>—</option>';
      if(sel.innerHTML!==opts)sel.innerHTML=opts;sel.value=this.selected;
      const signature=JSON.stringify([this.tab,this.tab==='overview'||this.tab==='library'?'':this.selected,this.german,(this.tab==='library'?[]:boxes.map(([id,s])=>[id,this.name(id,s),color(s.attributes),boxModel(s.attributes)])),this.config]);
      if(this.signature!==signature){
        this.signature=signature;main.replaceChildren();
        const title=document.createElement('h2');const current=tabs.find(([id])=>id===this.tab);title.textContent=this.t(current[1],current[2]);main.append(title);
        if(this.tab==='library'){this.make(LIBRARY,{},main);}
        else if(!boxes.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=this.t('Keine TeddyCloud-Toniebox erkannt. Wähle die Entitäten in der Kartenkonfiguration aus oder prüfe die Integration.','No TeddyCloud Toniebox detected. Configure entities or check the integration.');main.append(empty);}
        else if(this.tab==='overview'){
          const metrics=document.createElement('div');metrics.className='summary';
          metrics.innerHTML=[
            ['count',this.t('Tonieboxen','Tonieboxes'),'mdi:teddy-bear','var(--accent)'],
            ['online',this.t('Online','Online'),'mdi:wifi-check','var(--success-color,#329568)'],
            ['playing',this.t('Spielen gerade','Playing'),'mdi:play-circle-outline','var(--accent)']
          ].map(([k,label,icon,tint])=>`<div class="metric" style="--metric-color:${tint}"><div class="metric-icon">${mdi(icon)}</div><div><small>${label}</small><strong data-metric="${k}">0</strong></div></div>`).join('');main.append(metrics);
          const heading=document.createElement('h3');heading.className='section-title';heading.textContent=this.t('Meine Tonieboxen','My Tonieboxes');main.append(heading);
          const grid=document.createElement('div');grid.className='box-grid';main.append(grid);
          for(const [id,state] of boxes)grid.append(this.tile(id,state));
        }else{
          const state=boxes.find(([id])=>id===this.selected)?.[1];const cfg={entity:this.selected,name:this.name(this.selected,state),composition:true};
          if(this.tab==='player'){
            const grid=document.createElement('div');grid.className='detail-grid';main.append(grid);
            const player=this.section(grid,this.t('Aktueller Tonie','Current Tonie'),'mdi:music-note');
            const status=this.section(grid,this.t('Toniebox-Status','Toniebox status'),'mdi:information-outline');
            this.make(PLAYER,{...cfg,mode:'player'},player);
            this.make(PLAYER,{...cfg,mode:'custom',layout:'stack',sections:['volume','ears']},status);
          }
          if(this.tab==='settings'){
            const grid=document.createElement('div');grid.className='detail-grid';main.append(grid);
            const controls=this.section(grid,this.t('Toniebox','Toniebox'),'mdi:tune-variant');
            const light=this.section(grid,this.t('Raumlicht','Room lights'),'mdi:lightbulb-outline');
            this.make(PLAYER,{...cfg,mode:'settings'},controls);
            this.make(LIGHT,cfg,light);
          }
        }
      }
      for(const card of main.querySelectorAll(PLAYER+','+LIBRARY+','+LIGHT))card.hass=this._hass;
      const statesById=new Map(boxes);for(const tile of main.querySelectorAll('.box-tile')){const state=statesById.get(tile.dataset.box);if(state)this.updateTile(tile,state);}
      for(const [key,value] of [['count',boxes.length],['online',boxes.filter(([,s])=>this.online(s)).length],['playing',boxes.filter(([,s])=>this.online(s)&&s.state==='playing').length]]){const el=main.querySelector('[data-metric='+key+']');if(el)el.textContent=value;}
    }
  }
  customElements.define(TAG,TeddyCloudDashboard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(card => card.type===TAG)) window.customCards.push({
    type:TAG,name:'TeddyCloud Dashboard TEST',description:'Separates Test-Dashboard / Separate experimental dashboard',preview:false
  });
  const strategyType='teddycloud-dashboard-test';
  const strategyTag='ll-strategy-dashboard-'+strategyType;
  class TeddyCloudDashboardTestStrategy extends HTMLElement {
    static getCreateSuggestions() {return {title:'TeddyCloud Dashboard TEST',icon:'mdi:teddy-bear'};}
    static async generate(config) {
      const card={type:'custom:'+TAG};
      if(Array.isArray(config?.entities)) card.entities=config.entities;
      return {title:config?.title||'TeddyCloud Dashboard TEST',views:[{title:'TeddyCloud',path:'start',type:'panel',cards:[card]}]};
    }
  }
  if(!customElements.get(strategyTag)) customElements.define(strategyTag,TeddyCloudDashboardTestStrategy);
  window.customStrategies=window.customStrategies||[];
  if(!window.customStrategies.some(s=>s.type===strategyType&&s.strategyType==='dashboard'))window.customStrategies.push({
    type:strategyType,strategyType:'dashboard',name:'TeddyCloud Dashboard TEST',
    description:'Experimentelles, separates Dashboard für die installierte TeddyCloud-Integration.',
    documentationURL:'https://github.com/mirkohd1999/TeddyCloud-Dashboard-Test'
  });
})();
