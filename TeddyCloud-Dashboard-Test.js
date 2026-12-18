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
    ['overview','Übersicht','Overview','▦'],['player','Player','Player','♫'],
    ['library','Bibliothek','Library','▤'],['light','Raumlicht','Room lights','☀'],
    ['settings','Einstellungen','Settings','⚙']
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const color = a => /^#[0-9a-f]{6}$/i.test(a?.box_color || '') ? a.box_color : '#8274bd';
  class TeddyCloudDashboard extends HTMLElement {
    constructor() {
      super(); this.attachShadow({mode:'open'}); this.tab='overview'; this.selected='';
      this.shadowRoot.innerHTML = `<style>
        :host{display:block;color:var(--primary-text-color,#20242b);container-type:inline-size;font:inherit}
        *{box-sizing:border-box}
        .shell{background:var(--primary-background-color,#f5f6f8);border:1px solid var(--divider-color,#dce0e6);border-radius:14px;padding:20px;min-width:0}
        header{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:20px;flex-wrap:wrap}
        .brand{display:flex;align-items:center;gap:12px}.brand-icon{width:44px;height:44px;display:grid;place-items:center;border-radius:12px;background:var(--primary-color,#168cbe);color:white;font-size:23px}
        h1{font-size:23px;line-height:1.2;margin:0;font-weight:720;letter-spacing:-.4px} .subtitle{font-size:12px;color:var(--secondary-text-color,#6d7580);margin-top:4px}
        .select-wrap{display:grid;gap:5px;font-size:12px;color:var(--secondary-text-color,#6d7580)}select,button{font:inherit;color:inherit}select{max-width:100%;min-height:42px;border:1px solid var(--divider-color,#dce0e6);border-radius:10px;padding:8px 12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#20242b)}
        nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;background:var(--card-background-color,#fff);padding:6px;border:1px solid var(--divider-color,#dce0e6);border-radius:12px;margin-bottom:20px}
        nav button{border:0;background:transparent;border-radius:8px;display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 6px;min-height:44px;cursor:pointer;font-size:13px;font-weight:600;white-space:nowrap}nav button[aria-current=page]{background:color-mix(in srgb,var(--primary-color,#168cbe) 15%,transparent);color:var(--primary-color,#168cbe)}nav .icon{font-size:18px;line-height:1}
        button:focus-visible,select:focus-visible{outline:2px solid var(--primary-color,#168cbe);outline-offset:2px}
        h2{font-size:19px;margin:0 0 12px;font-weight:700}.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:20px}
        .metric{background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#dce0e6);border-radius:12px;padding:14px;min-width:0}.metric small{display:block;font-size:12px;color:var(--secondary-text-color,#6d7580);margin-bottom:5px}.metric strong{font-size:24px;font-variant-numeric:tabular-nums}
        .box-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px;margin-bottom:20px}.card-wrap{min-width:0;display:grid;align-content:start;gap:8px}
        .box-open{padding:10px;border:1px solid var(--divider-color,#dce0e6);border-radius:8px;background:var(--card-background-color,#fff);cursor:pointer;min-height:44px;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-weight:600}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px;background:var(--box-color);flex:none}.box-open span:first-child{overflow-wrap:anywhere}
        .detail-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;align-items:start}.stack{display:grid;gap:12px;min-width:0}.empty{padding:22px;border-radius:12px;border:1px solid var(--divider-color,#dce0e6);background:var(--card-background-color,#fff);color:var(--secondary-text-color,#6d7580);line-height:1.5}.error{color:var(--error-color,#b33)}
        @container(max-width:680px){.shell{padding:14px}.detail-grid{grid-template-columns:1fr}nav button{flex-direction:column;gap:5px;font-size:11px;padding:8px 2px;white-space:normal}nav .icon{font-size:20px}.metric{padding:10px}.metric small{font-size:11px}.metric strong{font-size:21px}}
        @container(max-width:360px){.shell{padding:10px}nav{gap:2px;padding:3px}nav button{font-size:10px}.summary{gap:5px}.metric{padding:8px}}
      </style><section class="shell"><header><div class="brand"><div class="brand-icon" aria-hidden="true">♫</div><div><h1>TeddyCloud · TEST</h1><div class="subtitle"></div></div></div><label class="select-wrap"><span></span><select id="box"></select></label></header><nav aria-label="Dashboard"></nav><main></main></section>`;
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
    make(tag, config, parent){
      if(!customElements.get(tag)){parent.innerHTML='<div class="empty">'+this.t('TeddyCloud-Kartenressource fehlt oder lädt noch.','TeddyCloud card resource missing or loading.')+'</div>';return;}
      const card=document.createElement(tag);card.setConfig(config);card.hass=this._hass;parent.append(card);
    }
    update(){
      if(!this.config||!this._hass)return;
      const boxes=this.boxes(), q=s=>this.shadowRoot.querySelector(s), main=q('main');
      if(!boxes.some(([id])=>id===this.selected))this.selected=boxes[0]?.[0]||'';
      const nav=q('nav');const navKey=this.german+'|'+this.tab;
      if(this.navKey!==navKey){nav.innerHTML=tabs.map(([id,de,en,icon])=>`<button data-tab="${id}" ${this.tab===id?'aria-current="page"':''}><span class="icon" aria-hidden="true">${icon}</span><span>${this.t(de,en)}</span></button>`).join('');this.navKey=navKey;}
      q('.subtitle').textContent=this.t('Toniebox-Dashboard','Toniebox dashboard');
      q('.select-wrap span').textContent=this.t('Toniebox auswählen','Select Toniebox');const sel=q('select');sel.hidden=false;sel.disabled=!boxes.length;
      const opts=boxes.map(([id,s])=>`<option value="${esc(id)}">${esc(this.name(id,s))}</option>`).join('')||'<option>—</option>';
      if(sel.innerHTML!==opts)sel.innerHTML=opts;sel.value=this.selected;
      const signature=JSON.stringify([this.tab,this.tab==='overview'||this.tab==='library'?'':this.selected,this.german,(this.tab==='library'?[]:boxes.map(([id,s])=>[id,this.name(id,s),color(s.attributes)])),this.config]);
      if(this.signature!==signature){
        this.signature=signature;main.replaceChildren();
        const title=document.createElement('h2');const current=tabs.find(([id])=>id===this.tab);title.textContent=this.t(current[1],current[2]);main.append(title);
        if(this.tab==='library'){this.make(LIBRARY,{},main);}
        else if(!boxes.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=this.t('Keine TeddyCloud-Toniebox erkannt. Wähle die Entitäten in der Kartenkonfiguration aus oder prüfe die Integration.','No TeddyCloud Toniebox detected. Configure entities or check the integration.');main.append(empty);}
        else if(this.tab==='overview'){
          const metrics=document.createElement('div');metrics.className='summary';metrics.innerHTML=[['count',this.t('Tonieboxen','Tonieboxes')],['online',this.t('Online','Online')],['playing',this.t('Wiedergabe','Playing')]].map(([k,label])=>`<div class="metric"><small>${label}</small><strong data-metric="${k}">0</strong></div>`).join('');main.append(metrics);
          const grid=document.createElement('div');grid.className='box-grid';main.append(grid);
          for(const [id,s] of boxes){const wrap=document.createElement('div');wrap.className='card-wrap';grid.append(wrap);this.make(PLAYER,{entity:id,name:this.name(id,s),mode:'compact',composition:true},wrap);const b=document.createElement('button');b.className='box-open';b.dataset.box=id;b.innerHTML=`<span><i class="dot" style="--box-color:${color(s.attributes)}"></i>${esc(this.name(id,s))}</span><span aria-hidden="true">›</span>`;wrap.append(b);}
        }else{
          const state=boxes.find(([id])=>id===this.selected)?.[1];const cfg={entity:this.selected,name:this.name(this.selected,state),composition:true};
          if(this.tab==='player'){const grid=document.createElement('div');grid.className='detail-grid';main.append(grid);this.make(PLAYER,{...cfg,mode:'player'},grid);this.make(PLAYER,{...cfg,mode:'status'},grid);}
          if(this.tab==='light')this.make(LIGHT,cfg,main);
          if(this.tab==='settings')this.make(PLAYER,{...cfg,mode:'settings'},main);
        }
      }
      for(const card of main.querySelectorAll(PLAYER+','+LIBRARY+','+LIGHT))card.hass=this._hass;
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
