(function(){
 const audio=new Audio('https://ccconsciousness.github.io/NEMORTALITY-RPG-Engine/ambience.mp3');audio.loop=true;audio.preload='auto';audio.volume=.55;
 let enabled=true;try{enabled=localStorage.getItem('yodabuntu-ambience')!=='off'}catch(e){}
 const button=document.createElement('button');button.type='button';button.id='ambienceToggle';
 button.style.cssText='position:fixed;left:12px;top:12px;z-index:10000;width:44px;height:44px;padding:0;border-radius:50%;background:#10251f;color:#fff;border:1px solid #698d76;touch-action:none;user-select:none;cursor:grab;margin:0';
 let ctx,master,buffer,loading,source,starting=false,failed=false;
 function sync(){button.textContent=enabled?'🔊':'🔇';button.setAttribute('aria-label',enabled?'Mute ambience':'Enable ambience');button.setAttribute('aria-pressed',String(enabled))}
 function prepare(){if(loading)return loading;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio unavailable');ctx=new C();master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination);
 loading=fetch('https://ccconsciousness.github.io/NEMORTALITY-RPG-Engine/ambience.mp3').then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).then(a=>ctx.decodeAudioData(a)).then(raw=>{
 const n=raw.length,f=Math.min(Math.floor(raw.sampleRate*2),Math.floor(n/4));if(f<2)return raw;
 const loop=ctx.createBuffer(raw.numberOfChannels,n-f,raw.sampleRate);
 for(let c=0;c<raw.numberOfChannels;c++){const input=raw.getChannelData(c),out=loop.getChannelData(c);out.set(input.subarray(f,n-f));for(let i=0;i<f;i++){const t=i/(f-1);const w=.5-.5*Math.cos(Math.PI*t);out[n-2*f+i]=input[n-f+i]*(1-w)+input[i]*w}}return loop;
 }).then(b=>buffer=b);return loading}
 function fallback(){if(enabled&&audio.paused)audio.play().catch(()=>{})}
 function play(){if(!enabled)return;if(failed){fallback();return}try{const ready=prepare();const resume=ctx.resume();if(starting||source){resume.catch(()=>{});return}starting=true;Promise.all([ready,resume]).then(()=>{if(!enabled||source||ctx.state!=='running')return;source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(master);source.start()}).catch(()=>{if(!buffer&&ctx.state==='running'){failed=true;fallback()}}).finally(()=>{starting=false})}catch(e){failed=true;fallback()}}
 function stop(){if(source){source.stop();source.disconnect();source=null}audio.pause()}
 function unlock(e){if(e.target!==button)play()}
 document.addEventListener('click',unlock,true);document.addEventListener('pointerup',unlock,true);document.addEventListener('touchend',unlock,true);document.addEventListener('keydown',unlock,true);window.addEventListener('pageshow',play);
 let drag=null,suppressClick=false;
 function place(x,y){button.style.left=Math.max(0,Math.min(window.innerWidth-button.offsetWidth,x))+'px';button.style.top=Math.max(0,Math.min(window.innerHeight-button.offsetHeight,y))+'px'}
 button.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;const rect=button.getBoundingClientRect();suppressClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,moved:false};button.setPointerCapture(e.pointerId)});
 button.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;button.style.cursor='grabbing';place(drag.left+dx,drag.top+dy)});
 function endDrag(e){if(!drag||drag.id!==e.pointerId)return;suppressClick=drag.moved;drag=null;button.style.cursor='grab'}
 button.addEventListener('pointerup',endDrag);button.addEventListener('pointercancel',endDrag);button.addEventListener('lostpointercapture',endDrag);
 window.addEventListener('resize',()=>{const rect=button.getBoundingClientRect();place(rect.left,rect.top)});
 button.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){suppressClick=false;return}enabled=!enabled;try{localStorage.setItem('yodabuntu-ambience',enabled?'on':'off')}catch(e){}if(enabled)play();else stop();sync()});
 sync();document.body.appendChild(button);play();
})();
