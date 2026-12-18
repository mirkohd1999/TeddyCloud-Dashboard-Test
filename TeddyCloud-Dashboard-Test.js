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
  const UNKNOWN_ART='/teddycloud-homeassistant/unknown-tonie.png';
  const privateImage = url => typeof url==='string' && /^\/api\/teddycloud_homeassistant\/images\/(figures|library)\/[a-z0-9_-]{1,80}\.(png|jpg|webp)(\?v=[0-9]+)?$/i.test(url);
  function safeImage(url){
    if(typeof url!=='string'||/[\\\u0000-\u0020\u007f]/.test(url))return '';
    if(url===UNKNOWN_ART)return url;
    if(url.startsWith('/local/')&&!/(?:^|\/)(?:\.{1,2}|%2e[^/]*)(?:\/|$)/i.test(url)&&!/%(?:2f|5c|00|25)/i.test(url))return url;
    try{const u=new URL(url);return /^https?:\/\//i.test(url)&&['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password?url:'';}catch(_){return '';}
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
        nav button{border:0;background:transparent;border-radius:11px;display:flex;align-items:center;justify-content:center;gap:9px;padding:12px 7px;min-height:50px;cursor:pointer;font-size:14px;font-weight:600;white-space:nowrap;color:var(--muted);transition:background .16s,color .16s}nav button ha-icon{--mdc-icon-size:22px;flex:none}nav button[aria-current=page]{background:color-mix(in srgb,var(--accent) 15%,var(--surface));color:var(--ink);box-shadow:none}nav button[aria-current=page] ha-icon{color:var(--accent)}nav button:hover:not([aria-current=page]){background:var(--soft);color:var(--ink)}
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

        .player-hero{--box-color:var(--accent);display:grid;grid-template-columns:minmax(0, .95fr) minmax(0,1.05fr);gap:clamp(16px,3cqw,42px);align-items:center;padding:clamp(16px,3cqw,35px);min-width:0;border:1px solid var(--line);border-radius:24px;background:radial-gradient(ellipse at 18% 44%,color-mix(in srgb,var(--box-color) 20%,transparent),transparent 58%),var(--surface);overflow:hidden}
        .player-art{position:relative;display:grid;place-items:center;min-width:0;height:clamp(260px,36cqw,390px);isolation:isolate}
        .player-art .box-image{position:absolute;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 13px 15px #00000028);z-index:1}
        .player-art .box-placeholder{--mdc-icon-size:120px;color:var(--box-color)}
        .player-art .figure-image{position:absolute;object-fit:contain;z-index:2;right:2%;bottom:4%;width:43%;height:45%;filter:drop-shadow(0 6px 6px #0005)}
        .player-art .figure-image[data-placeholder=true]{width:24%;height:24%;right:5%;bottom:7%}
        .player-info{display:grid;align-content:center;gap:12px;min-width:0;padding:5px 0}
        .player-name{color:var(--muted);font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;overflow-wrap:anywhere;flex-wrap:wrap}
        .player-name .status{margin-left:auto}
        .player-title{font-size:clamp(25px,3.8cqw,39px);line-height:1.13;font-weight:750;letter-spacing:-.7px;overflow-wrap:anywhere;margin:0}
        .playback-progress{margin-top:12px;padding:17px 0 0;border-top:1px solid var(--line);min-width:0}
        .time-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:12px 0 13px}
        .time-row>div{display:grid;gap:5px;min-width:0}.time-row>div:last-child{text-align:right}
        .time-value{font-size:clamp(25px,3.1cqw,34px);line-height:1.1;font-weight:720;font-variant-numeric:tabular-nums}.time-label,.progress-note{font-size:12px;color:var(--muted);line-height:1.4}
        .progress-bar{height:10px;border-radius:20px;overflow:hidden;background:color-mix(in srgb,var(--ink) 13%,transparent)}
        .progress-fill{height:100%;width:0;background:var(--box-color);border-radius:20px;transition:width .25s linear}
        .progress-note{margin-top:10px}
        .status-heading{font-size:19px;font-weight:720;margin:24px 0 12px;letter-spacing:-.2px}
        .status-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
        .stat-card{display:flex;align-items:center;gap:13px;min-width:0;background:var(--surface);padding:16px;border:1px solid var(--line);border-radius:18px}
        .stat-icon{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:13px;background:color-mix(in srgb,var(--accent) 12%,var(--surface));color:var(--accent)}
        .stat-icon ha-icon{--mdc-icon-size:24px}.stat-card[data-tone=good] .stat-icon{color:var(--success-color,#329568);background:color-mix(in srgb,var(--success-color,#329568) 14%,var(--surface))}.stat-card[data-tone=muted] .stat-icon{color:var(--muted);background:var(--soft)}
        .stat-text{min-width:0;display:grid;gap:5px}.stat-label{font-size:12px;color:var(--muted);overflow-wrap:anywhere}.stat-value{font-size:17px;line-height:1.25;font-weight:680;overflow-wrap:anywhere}
        .settings-flow{display:grid;gap:22px;max-width:820px}.settings-flow .section-card{padding:0 0 18px;border-bottom:1px solid var(--line)}.settings-flow .section-card:last-child{border:0}.settings-flow .section-card h3{font-size:18px;color:var(--ink);margin:0 0 7px}.settings-flow .section-card h3 ha-icon{--mdc-icon-size:24px}
        @container(max-width:680px){.player-hero{grid-template-columns:1fr;padding:18px;gap:10px}.player-art{height:clamp(220px,70cqw,330px)}.player-info{gap:9px}.status-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.stat-card{padding:12px;gap:9px;min-height:84px}.stat-icon{width:34px;height:34px;border-radius:10px}.stat-icon ha-icon{--mdc-icon-size:20px}.stat-value{font-size:15px}.stat-label{font-size:11px}}
        @container(max-width:350px){.stat-card{flex-direction:column;align-items:flex-start;gap:6px;padding:10px}.player-title{font-size:25px}.player-name .status{margin-left:0}}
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
    set hass(hass) {
      if(this._hass?.connection!==hass?.connection||this._hass?.user?.id!==hass?.user?.id){
        this._figureRequest=null;this.signature=null;
      }
      this._hass=hass;this.update();
    }
    connectedCallback() {clearInterval(this._playerTimer);this._playerTimer=setInterval(()=>this.refreshPlayer(),1000);Promise.all([PLAYER,LIBRARY,LIGHT].map(tag=>customElements.whenDefined(tag))).then(()=>{if(this.isConnected){this.signature=null;this.update();}});this.update();}
    disconnectedCallback(){clearInterval(this._playerTimer);this._playerTimer=null;this._figureRequest=null;}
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

    playbackInfo(state,now=Date.now()){
      const a=state.attributes||{},active=this.online(state)&&a.figure_present!==false;
      const duration=active&&Number.isFinite(Number(a.media_duration))&&Number(a.media_duration)>0?Number(a.media_duration):null;
      const started=a.estimated_playback_started?Date.parse(a.estimated_playback_started):NaN;
      const elapsed=active&&state.state==='playing'&&Number.isFinite(started)&&duration!==null?Math.min(duration,Math.max(0,(now-started)/1000)):null;
      return {duration,elapsed,percent:elapsed!==null&&duration?elapsed*100/duration:null};
    }
    fmtTime(value){
      if(value===null||!Number.isFinite(value))return '–:––';
      const n=Math.max(0,Math.floor(value)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),sec=String(n%60).padStart(2,'0');
      return h?h+':'+String(m).padStart(2,'0')+':'+sec:m+':'+sec;
    }
    statuses(id,state){
      const a=state.attributes||{},online=this.online(state),unknown=this.t('Unbekannt','Unknown');
      const raw=a.volume_level_raw;
      const volume=online&&raw!==null&&raw!==undefined&&String(raw).trim()!==''&&Number.isInteger(Number(raw))&&Number(raw)>=0&&Number(raw)<=16?Math.round(Number(raw)*100/16)+' %':unknown;
      const charger=String(a.charger??'').trim().toUpperCase();
      const chargerValue=!online?unknown:['ON','TRUE','1'].includes(charger)?this.t('Auf Ladestation','On charger'):['OFF','FALSE','0'].includes(charger)?this.t('Nicht auf Ladestation','Off charger'):unknown;
      const ear=suffix=>{
        const name=this.name(id,state)+' '+suffix;
        const entry=Object.entries(this._hass?.states||{}).find(([key,item])=>key.startsWith('sensor.')&&item.attributes?.friendly_name===name)?.[1];
        return !online||!entry||['unknown','unavailable'].includes(entry.state)?unknown:entry.state==='pressed'?this.t('Gedrückt','Pressed'):this.t('Nicht gedrückt','Not pressed');
      };
      return [
        ['connection','mdi:wifi',this.t('Verbindung','Connection'),online?this.t('Online','Online'):this.t('Offline','Offline'),online?'good':'muted'],
        ['playback','mdi:play-circle-outline',this.t('Wiedergabe','Playback'),!online?unknown:state.state==='playing'?this.t('Spielt','Playing'):this.t('Keine Wiedergabe gemeldet','No playback reported'),online&&state.state==='playing'?'good':'muted'],
        ['volume','mdi:volume-high',this.t('Lautstärke','Volume'),volume,volume===unknown?'muted':'normal'],
        ['charger','mdi:power-plug-outline',this.t('Ladestation','Charging station'),chargerValue,chargerValue===unknown?'muted':'normal'],
        ['large-ear','mdi:gesture-tap',this.t('Großes Ohr','Large ear'),ear('Großes Ohr (lauter)'),'normal'],
        ['small-ear','mdi:gesture-tap',this.t('Kleines Ohr','Small ear'),ear('Kleines Ohr (leiser)'),'normal']
      ];
    }
    playerView(parent,id,state){
      const hero=document.createElement('section');hero.className='player-hero';hero.style.setProperty('--box-color',color(state.attributes));
      hero.innerHTML=`<div class="player-art"><ha-icon class="box-placeholder" icon="mdi:teddy-bear" aria-hidden="true"></ha-icon><img class="box-image" alt="" src="/teddycloud-homeassistant/boxes/${boxModel(state.attributes)}.png"><img class="figure-image" alt="${this.t('Tonie-Bild','Tonie image')}" hidden></div>
        <div class="player-info"><div class="player-name"><span class="player-box-name"></span><span class="status"></span></div><h3 class="player-title"></h3>
        <div class="playback-progress"><div class="time-row"><div><span class="time-label">${this.t('Wiedergabezeit','Elapsed time')}</span><strong class="time-value elapsed">–:––</strong></div><div><span class="time-label">${this.t('Gesamtdauer','Duration')}</span><strong class="time-value total">–:––</strong></div></div><div class="progress-bar"><div class="progress-fill"></div></div><div class="progress-note"></div></div></div>`;
      parent.append(hero);
      const box=hero.querySelector('.box-image'),fallback=hero.querySelector('.box-placeholder');
      const imageState=()=>{box.hidden=box.complete&&!box.naturalWidth;fallback.hidden=box.complete&&!!box.naturalWidth;};
      box.addEventListener('load',imageState);box.addEventListener('error',imageState);imageState();
      const figure=hero.querySelector('.figure-image');
      figure.addEventListener('error',()=>{if(figure.getAttribute('src')===UNKNOWN_ART){figure.hidden=true;return;}figure.dataset.placeholder='true';figure.src=UNKNOWN_ART;});
      const heading=document.createElement('h3');heading.className='status-heading';heading.textContent=this.t('Toniebox-Status','Toniebox status');parent.append(heading);
      const grid=document.createElement('div');grid.className='status-grid';grid.innerHTML=this.statuses(id,state).map(([key,icon,label])=>`<section class="stat-card" data-stat="${key}"><div class="stat-icon">${mdi(icon)}</div><div class="stat-text"><span class="stat-label">${label}</span><strong class="stat-value"></strong></div></section>`).join('');parent.append(grid);
      this._figureRequest=null;this.refreshPlayer();
    }
    updateFigure(img,state){
      const a=state.attributes||{};
      const url=this.online(state)&&a.figure_present!==false?(a.cover_url||a.entity_picture||a.fallback_cover||(a.figure_present===true?UNKNOWN_ART:'')):'';
      const show=src=>{if(!src){img.hidden=true;img.removeAttribute('src');return;}img.dataset.placeholder=String(src===UNKNOWN_ART);if(img.getAttribute('src')!==src)img.src=src;img.hidden=false;};
      const key=this.selected+'|'+url+'|'+String(a.image_generation||'');
      const previous=this._figureRequest;
      if(previous?.key===key&&previous.img===img&&previous.until>Date.now())return;
      if(!privateImage(url)){this._figureRequest={key,img,until:Infinity};show(safeImage(url)|| (url?UNKNOWN_ART:''));return;}
      const item={key,img,until:Date.now()+30000};this._figureRequest=item;if(previous?.key!==key||previous.img!==img)show('');
      if(!this._hass?.callWS)return;
      const hass=this._hass;
      Promise.resolve().then(()=>hass.callWS({type:'auth/sign_path',path:url,expires:300})).then(result=>{
        if(this._figureRequest!==item||!img.isConnected)return;
        const signed=result?.path;
        if(typeof signed!=='string'||signed.split('?')[0]!==url.split('?')[0]||!/[?&]authSig=[a-z0-9._~-]+(?:&|$)/i.test(signed))throw Error('Invalid image signature');
        item.until=Date.now()+240000;show(signed);
      }).catch(()=>{if(this._figureRequest===item&&img.isConnected)show(UNKNOWN_ART);});
    }
    refreshPlayer(){
      if(this.tab!=='player'||!this._hass)return;
      const state=this.boxes().find(([id])=>id===this.selected)?.[1],hero=this.shadowRoot?.querySelector('.player-hero');
      if(!state||!hero)return;
      const q=sel=>hero.querySelector(sel);
      q('.player-box-name').textContent=this.name(this.selected,state);q('.player-title').textContent=this.track(state);
      const [kind,label]=this.tileStatus(state);q('.status').dataset.state=kind;q('.status').textContent=label;
      const {duration,elapsed,percent}=this.playbackInfo(state);
      q('.elapsed').textContent=this.fmtTime(elapsed);q('.total').textContent=this.fmtTime(duration);
      q('.progress-fill').style.width=(percent??0)+'%';
      const bar=q('.progress-bar');
      if(percent!==null){bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',this.t('Geschätzte Wiedergabezeit','Estimated playback time'));bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(Math.round(percent)));}
      else{bar.removeAttribute('role');bar.removeAttribute('aria-valuenow');bar.removeAttribute('aria-label');bar.removeAttribute('aria-valuemin');bar.removeAttribute('aria-valuemax');}
      q('.progress-note').textContent=elapsed!==null?this.t('Wiedergabefortschritt geschätzt','Estimated playback progress'):duration===null?this.t('Wiedergabezeit und Dauer nicht verfügbar','Playback time and duration unavailable'):this.t('Aktuelle Wiedergabezeit nicht gemeldet','Current playback time not reported');
      this.updateFigure(q('.figure-image'),state);
      for(const [key,icon,caption,value,tone] of this.statuses(this.selected,state)){
        const tile=this.shadowRoot.querySelector('[data-stat="'+key+'"]');if(tile){tile.dataset.tone=tone;tile.querySelector('.stat-value').textContent=value;}
      }
    }
    flattenSettings(card){
      // Adapt only cards within the test dashboard. Adopted styles survive
      // the original card re-render, without changing its controls or source.
      if(!card?.shadowRoot||typeof CSSStyleSheet==='undefined')return;
      try{
        const sheet=new CSSStyleSheet();
        sheet.replaceSync('ha-card{padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important;border-radius:0!important}.panel,.setting,.light-status,.light-color{background:transparent!important;border-radius:0!important;box-shadow:none!important}.panel{padding:0!important;border:0!important}.panel-title,.box-name{display:none!important}.light-status,.light-color{padding:8px 0!important}.setting+.setting{border-top:1px solid var(--divider-color,#8883)!important;padding-top:12px!important}');
        card.shadowRoot.adoptedStyleSheets=[...card.shadowRoot.adoptedStyleSheets,sheet];
      }catch(_){/* Older browsers retain the original card styling. */}
    }
    section(parent,label,icon){
      const section=document.createElement('section');section.className='section-card';
      const title=document.createElement('h3');title.innerHTML=mdi(icon);title.append(document.createTextNode(label));section.append(title);parent.append(section);return section;
    }
    make(tag, config, parent){
      if(!customElements.get(tag)){const message=document.createElement('div');message.className='empty';message.textContent=this.t('TeddyCloud-Kartenressource fehlt oder lädt noch.','TeddyCloud card resource missing or loading.');parent.append(message);return;}
      const card=document.createElement(tag);card.setConfig(config);card.hass=this._hass;parent.append(card);return card;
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
          if(this.tab==='player')this.playerView(main,this.selected,state);
          if(this.tab==='settings'){
            const flow=document.createElement('div');flow.className='settings-flow';main.append(flow);
            const controls=this.section(flow,this.t('Toniebox','Toniebox'),'mdi:tune-variant');
            const light=this.section(flow,this.t('Raumlicht','Room lights'),'mdi:lightbulb-outline');
            this.flattenSettings(this.make(PLAYER,{...cfg,mode:'settings'},controls));
            this.flattenSettings(this.make(LIGHT,cfg,light));
          }
        }
      }
      for(const card of main.querySelectorAll(PLAYER+','+LIBRARY+','+LIGHT))card.hass=this._hass;
      if(this.tab==='player')this.refreshPlayer();else this._figureRequest=null;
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
