import "./picker.css";
const clamp=(v,limit=1)=>Math.max(0,Math.min(limit,v));
const byte=x=>Math.round(clamp(x)*255);
export const hexColor=c=>"#"+c.slice(0,3).map(v=>byte(v).toString(16).padStart(2,"0")).join("").toUpperCase();
export function parseColor(text,alpha=1){
  let s=text.trim().replace(/^#/,"");
  if(!/^(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(s))return null;
  if(s.length<=4)s=[...s].map(x=>x+x).join("");
  const c=s.match(/../g).map(x=>parseInt(x,16)/255);
  if(c.length===3)c.push(alpha);
  return c;
}
function hsv([r,g,b],h=0){
  const v=Math.max(r,g,b),d=v-Math.min(r,g,b);
  if(d)h=((v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)+6)%6*60;
  return [h,v?d/v:0,v];
}
function rgb(h,s,v,a){
  const f=n=>{const k=(n+h/60)%6;return v*(1-s*clamp(Math.min(k,4-k)))};
  return [f(5),f(3),f(1),a];
}
const key="shaderpocket.recentColors";
const preset=["#FF486B","#FF9348","#FFE870","#4BE894","#20E4FF","#4675FF","#AC69FF","#FFFFFF","#111324"];
function recents(){
  try{return JSON.parse(localStorage.getItem(key)||"[]").filter(x=>typeof x==="string"&&parseColor(x)).slice(0,9)}catch{return []}
}
function paint(el,c){
  el.style.setProperty("--ink",hexColor(c)+byte(c[3]??1).toString(16).padStart(2,"0"));
}
export function swatch(read,write,before){
  const b=document.createElement("button");
  b.className="spSwatch spCheck";
  b.type="button";
  b.refresh=()=>{
    const c=read();paint(b,c);
    b.title="Edit color · "+hexColor(c);
    b.setAttribute("aria-label",b.title);
  };
  b.refresh();
  b.onclick=()=>openPicker(b,read,write,before);
  return b;
}
function openPicker(anchor,read,write,before){
  const original=[...read()];
  let color=original.map(x=>clamp(x)),[h,s,v]=hsv(color),modified=false;
  const d=document.createElement("dialog");
  d.id="spPicker";
  d.setAttribute("aria-label","Color");
  d.innerHTML=`
    <div class="cpHead"><strong>Color</strong><span>⠿</span><button aria-label="Close">×</button></div>
    <div class="cpSV" tabindex="0" role="group" aria-label="Saturation and brightness"><i></i></div>
    <div class="cpTracks">
      <div class="cpPair"><button class="spCheck" title="Restore original" aria-label="Restore original"></button><span class="spCheck"></span></div>
      <div class="cpBars">
        <input aria-label="Hue" type="range" min="0" max="360" step="0.1">
        <input aria-label="Alpha" type="range" min="0" max="1" step="0.001">
      </div>
    </div>
    <div class="cpHex"><label for="cpHex">HEX</label><input id="cpHex" maxlength="9" spellcheck="false" autocomplete="off"><button title="Copy HEX">Copy</button></div>
    <div class="cpNums">${[..."RGBA"].map(k=>'<label>'+k+'<input aria-label="'+k+'" type="number" min="0" max="'+(k==="A"?1:255)+'" step="'+(k==="A"?0.01:1)+'" inputmode="'+(k==="A"?"decimal":"numeric")+'"></label>').join("")}</div>
    <div class="cpPalette"></div>
    <div class="cpActions"><button>Cancel</button><button>Apply</button></div>`;
  document.body.append(d);
  const $=q=>d.querySelector(q),sv=$(".cpSV"),hex=$("#cpHex"),[hue,alpha]=d.querySelectorAll(".cpBars input"),nums=[...d.querySelectorAll(".cpNums input")];
  const [reset,live]=$(".cpPair").children;
  paint(reset,original);
  function show(active){
    sv.style.backgroundColor="hsl("+h+" 100% 50%)";
    sv.firstChild.style.left=s*100+"%";
    sv.firstChild.style.top=(1-v)*100+"%";
    hue.value=h;alpha.value=color[3];
    paint(live,color);
    alpha.style.setProperty("--solid",hexColor(color));
    if(active!==hex)hex.value=hexColor(color);
    hex.setCustomValidity("");
    nums.forEach((f,i)=>{if(f!==active)f.value=i===3?+color[3].toFixed(4):byte(color[i])});
  }
  function change(c,active,keepHSV=false){
    if(!modified)before?.();
    modified=true;
    color=c;
    if(!keepHSV)[h,s,v]=hsv(color,h);
    show(active);write([...c]);anchor.refresh();
  }
  function fromHSV(){change(rgb(h,s,v,color[3]),null,true)}
  function locate(e){
    const r=sv.getBoundingClientRect();
    s=clamp((e.clientX-r.left)/r.width);
    v=1-clamp((e.clientY-r.top)/r.height);
    fromHSV();
  }
  sv.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    sv.focus({preventScroll:true});sv.setPointerCapture(e.pointerId);locate(e);
  };
  sv.onpointermove=e=>{if(sv.hasPointerCapture(e.pointerId))locate(e)};
  sv.onkeydown=e=>{
    if(!e.key.startsWith("Arrow"))return;
    e.preventDefault();const step=e.shiftKey ? 0.1 : 0.01;
    s=clamp(s+step*((e.key==="ArrowRight")-(e.key==="ArrowLeft")));
    v=clamp(v+step*((e.key==="ArrowUp")-(e.key==="ArrowDown")));fromHSV();
  };
  hue.oninput=()=>{h=+hue.value;fromHSV()};
  alpha.oninput=()=>change([...color.slice(0,3),+alpha.value],null,true);
  nums.forEach((f,i)=>{
    f.onfocus=()=>f.select();
    f.oninput=()=>{
      if(!Number.isFinite(f.valueAsNumber))return;
      const c=[...color];c[i]=clamp(+f.value/(i===3?1:255));change(c,f,i===3);
    };
    f.onblur=()=>show();
  });
  hex.onfocus=()=>hex.select();
  function useHex(final){
    const c=parseColor(hex.value,color[3]);
    if(c&&(final||[6,8].includes(hex.value.trim().replace(/^#/,"").length))){
      change(c,hex);
    }else if(!c)hex.setCustomValidity("Use #RGB, #RGBA, #RRGGBB or #RRGGBBAA");
    else hex.setCustomValidity("");
    return !!c;
  }
  hex.oninput=()=>useHex(false);
  hex.onchange=()=>{if(useHex(true))show()};
  $(".cpHex button").onclick=async e=>{
    const b=e.currentTarget;
    try{await navigator.clipboard.writeText(hexColor(color));b.textContent="Copied";setTimeout(()=>b.textContent="Copy",900)}
    catch{hex.select();document.execCommand("copy")}
  };
  function palette(label,arr){
    if(!arr.length)return;
    const line=document.createElement("div");
    for(const entry of arr){
      const b=document.createElement("button");
      b.title=entry;b.setAttribute("aria-label",entry);b.className="spCheck";
      paint(b,parseColor(entry));b.onclick=()=>change(parseColor(entry,color[3]));line.append(b);
    }
    const caption=document.createElement("small");caption.textContent=label;
    $(".cpPalette").append(caption,line);
  }
  palette("Palette",preset);palette("Recent",recents());
  reset.onclick=()=>change([...original]);
  function finish(ok){
    if(!d.open)return;
    if(ok&&document.activeElement===hex)useHex(true);
    if(ok&&!hex.reportValidity())return;
    hex.onchange=null;
    if(!ok&&modified){write([...original],true);anchor.refresh()}
    if(ok){
      const entry=hexColor(color)+byte(color[3]).toString(16).padStart(2,"0").toUpperCase();
      try{localStorage.setItem(key,JSON.stringify([entry,...recents().filter(x=>x!==entry)].slice(0,9)))}catch{}
    }
    d.close();d.remove();
  }
  d.oncancel=e=>{e.preventDefault();finish(false)};
  d.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();finish(true)}
  };
  $(".cpHead button").onclick=$(".cpActions button").onclick=()=>finish(false);
  $(".cpActions button:last-child").onclick=()=>finish(true);
  const head=$(".cpHead");
  function position(x,y){
    d.style.left=Math.max(4,Math.min(x,innerWidth-d.offsetWidth-5))+"px";
    d.style.top=Math.max(4,Math.min(y,innerHeight-d.offsetHeight-5))+"px";
  }
  head.onpointerdown=e=>{
    if(e.target.closest("button"))return;
    head.setPointerCapture(e.pointerId);
    const x=e.clientX-d.offsetLeft,y=e.clientY-d.offsetTop;
    head.onpointermove=m=>{if(head.hasPointerCapture(m.pointerId))position(m.clientX-x,m.clientY-y)};
  };
  show();d.showModal();
  const r=anchor.getBoundingClientRect();
  const x=r.right+12+d.offsetWidth<innerWidth?r.right+12:r.left-12-d.offsetWidth;
  position(x<0?(innerWidth-d.offsetWidth)/2:x,innerWidth<600?8:r.top-45);
  d.onpointerdown=e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish(false);
  };
}
