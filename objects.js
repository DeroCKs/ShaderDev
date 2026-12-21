import * as T from "three";
import {lens} from "./lens.js";
export function objects(scene,camera,renderer,controls,setMain,load,geometry){
 const $=id=>document.getElementById(id);
 $("threeHost").insertAdjacentHTML("beforebegin",`<details id="objects" open><summary>Scene · Objects</summary>
 <div class="objbar"><select id="effect"><option>Graph / HLSL</option><option>Black hole</option></select><button id="demoBH">Orbit demo</button><button id="backFile">+ Background…</button><input id="bgFile" type="file" hidden accept=".glb,.gltf,.obj,.fbx" multiple>
 <button id="skyButton">Sky…</button><input id="skyFile" type="file" accept="image/*" hidden><button id="resetSky">Stars</button><select id="kind">${$("meshType").innerHTML}</select><button id="plusObj">+ Add</button></div>
 <div class="objbar"><select id="obj"></select><button id="promote">Set main</button><button id="removeBg">Delete</button><button id="frontView">Front</button></div>
 <div class="objbar" id="coords"></div>
 <div class="objbar" id="gravity" hidden>Gravity <input type="range" min="0" max="1.5" step=".01" value="1" id="power"> Pixel <input type="range" min="1" max="12" value="1" id="block"></div></details>`);
 const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType}), bh=lens(), entries=[], resolution=new T.Vector2();
 target.texture.colorSpace=T.NoColorSpace;
 const stars=new T.BufferGeometry(),pts=[];
 for(let i=0;i<2300;i++)pts.push(...new T.Vector3().randomDirection().multiplyScalar(36).toArray());
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const skyDots=new T.Points(stars,new T.PointsMaterial({color:0xb8cdef,size:.072,transparent:true,opacity:.65}));scene.add(skyDots);
 const sky=document.createElement("canvas");sky.width=1024;sky.height=640;
 const ctx=sky.getContext("2d");ctx.fillStyle="#040611";ctx.fillRect(0,0,1024,640);
 for(const [x,y,r,c] of [[255,285,430,"#192747"],[770,425,390,"#2c1738"],[565,320,290,"#090619"]]){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c+"00");ctx.fillStyle=g;ctx.fillRect(0,0,1024,640);
 }
 const space=new T.CanvasTexture(sky);space.colorSpace=T.SRGBColorSpace;scene.background=space;
 function setSky(t){if(scene.background!==space)scene.background.dispose();scene.background=t;skyDots.visible=t===space;}
 $('resetSky').onclick=()=>setSky(space);
 $('skyButton').onclick=()=>$('skyFile').click();
 $('skyFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 const url=URL.createObjectURL(file);
 try{const img=await new T.TextureLoader().loadAsync(url);img.colorSpace=T.SRGBColorSpace;setSky(img);}
 catch{$('studioStatus').textContent="Image load failed";}finally{URL.revokeObjectURL(url);}
 };
 const current=()=>entries[$("obj").selectedIndex];
 const fields=['X','Y','Z','Scale','Yaw'].map((key,i)=>{
 const el=document.createElement('label');el.innerHTML=key+' <input type="number" step="'+(i===4?5:.1)+'">';
 $('coords').append(el);const input=el.firstChild.nextSibling;
 input.oninput=()=>{const v=input.valueAsNumber,o=current().obj;if(!Number.isFinite(v))return;
 if(i<3)o.position.setComponent(i,v);else if(i===3)o.scale.setScalar(Math.max(.01,v));else o.rotation.y=v*Math.PI/180;};
 return input;
 });
 function select(){
 const o=current().obj;[...o.position,o.scale.x,o.rotation.y*180/Math.PI].forEach((v,i)=>fields[i].value=+v.toFixed(3));
 $('promote').disabled=$('removeBg').disabled=current()===entries[0];
 }
 function refresh(e){
 $('obj').replaceChildren(...entries.map((a,i)=>new Option((i?'':'★ ')+a.name,i)));
 $('obj').selectedIndex=entries.indexOf(e);select();
 }
 $('obj').onchange=select;
 function dispose(e){
 scene.remove(e.obj);e.obj.traverse(o=>{o.geometry?.dispose();for(const m of [o.userData.restMat].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});
 }
 function activate(){
 const a=entries[0];setMain(a.obj);$('meshType').value=a.name;
 controls.target.copy(a.obj.position);controls.update();refresh(a);
 }
 function add(model,name,back=false){
 const obj=new T.Group();obj.add(model);scene.add(obj);
 model.traverse(o=>{if(o.isMesh){o.userData.restMat=o.material;o.frustumCulled=false;}});
 const e={obj,name};
 if(back){
 const k=entries.length-1;
 obj.position.copy(entries[0].obj.position).add(new T.Vector3((k%3-1)*1.5,Math.floor(k/3)%3*.95,-2.3-Math.floor(k/9)*2));
 entries.push(e);refresh(e);
 }else{
 if(entries.length){obj.position.copy(entries[0].obj.position);dispose(entries.shift());}
 entries.unshift(e);activate();
 }
 return obj;
 }
 $('promote').onclick=()=>{
 const e=current(),prev=entries[0];if(e===prev)return;
 prev.obj.traverse(o=>{if(o.isMesh)o.material=o.userData.restMat;});
 const p=e.obj.position.clone();e.obj.position.copy(prev.obj.position);prev.obj.position.copy(p);
 entries[entries.indexOf(e)]=prev;entries[0]=e;activate();
 };
 $('removeBg').onclick=()=>{if(current()!==entries[0]){dispose(entries.splice($('obj').selectedIndex,1)[0]);refresh(entries[0]);}};
 $('frontView').onclick=()=>{controls.target.copy(entries[0].obj.position);camera.position.copy(controls.target).add(new T.Vector3(0,0,3.8));controls.update();};
 $('backFile').onclick=()=>$('bgFile').click();
 $('bgFile').onchange=async e=>{const files=Array.from(e.target.files);e.target.value='';for(const f of files)await load(f,true);};
 function primitive(name,back,color=0x75bfff){
 return add(new T.Mesh(geometry(name),new T.MeshStandardMaterial({color,roughness:.36,metalness:.28})),name,back);
 }
 $('plusObj').onclick=()=>primitive($('kind').value,true);
 $('effect').onchange=()=>{$('gravity').hidden=!$('effect').selectedIndex;};
 let demo=[];
 $('demoBH').onclick=()=>{
 if(!demo.some(o=>o.parent)){
 const p=entries[0].obj.position;
 for(const [type,x,y,s,c] of [['Torus',-1.42,.28,.76,0x52cfff],['Sphere',1.45,-.5,.57,0xff863b],['Cube',.74,.78,.28,0x9987ff]]){
 const o=primitive(type,true,c);o.position.set(x,y,-1.7).add(p);o.scale.setScalar(s);o.rotation.set(.28,.48,.15);demo.push(o);
 }
 }
 $('effect').selectedIndex=1;$('effect').onchange();$('frontView').click();refresh(entries[0]);
 };
 bh.uniforms.sky.value=target.texture;
 return {add,primitive,bh,prepare(graph){
 const main=entries[0].obj,isBH=$('effect').selectedIndex===1;
 if(!isBH&&!graph?.fragmentShader.includes('spRead(' ,graph.fragmentShader.indexOf('void main()')))return;
 renderer.getDrawingBufferSize(resolution);target.setSize(resolution.x,resolution.y);
 main.visible=false;
 try{renderer.setRenderTarget(target);renderer.render(scene,camera);}
 finally{renderer.setRenderTarget(null);main.visible=true;}
 if(isBH){
 const u=bh.uniforms;u.origin.value.copy(main.position);u.radius.value=main.scale.x;u.size.value.copy(resolution);
 u.strength.value=+$('power').value;u.pixels.value=+$('block').value;
 u.clock.value=$('freeze').checked?+$('graphTime').value:performance.now()*.001;
 }else{graph.uniforms.spBackdrop.value=target.texture;graph.uniforms.spHasScene.value=1;}
 }};
}
