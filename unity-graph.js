// Unity Shader Graph MultiJson, URP. Each slot and node owns a distinct ID.
// Unknown mappings must fail before download instead of dropping an edge.
import {ports,outs} from "./catalog.js";
import {expand} from "./compiler.js";
const math=new Set("Absolute Add Subtract Multiply Divide Power Fraction Sign Length Maximum Minimum Step Smoothstep Sine Cosine Tangent Floor Round Ceiling Saturate Normalize Posterize Clamp Lerp Distance Reflect Modulo".split(" ").concat(["One Minus","Square Root","Dot Product","Cross Product"]));
const inputs=new Set(["Position","Time","Normal Vector","Tangent Vector","UV","Vertex Color"]);
const vectors={"Vector 2":2,"Vector 3":3,"Vector 4":4,Color:4,Float:1};
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const ref=o=>({m_Id:o?.m_ObjectId||""});
const xy=(x,y)=>({x,y});
const vec=v=>{
 const [x,y,z,w]=Array.isArray(v)?v:[v,v,v,v];
 return {x:x??0,y:y??0,z:z??0,w:w??0};
};
function value(kind,v=0){
 if(kind==="Vector1")return Number(v);
 if(kind==="DynamicValue"){
   const m={};
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)m["e"+i+j]=i===0?vec(v)["xyzw"[j]]:0;
   return m;
 }
 const a=vec(v);
 if(["Vector2","UV"].includes(kind))return xy(a.x,a.y);
 if(["Vector3","ColorRGB","Normal","Position","Tangent"].includes(kind))delete a.w;
 return a;
}
function gradient(n){
 const keys=n.stops.slice().sort((a,b)=>a[0]-b[0]);
 if(keys.length>8)throw Error("Unity Gradient supports up to 8 keys");
 const data={serializedVersion:"2",m_NumColorKeys:keys.length,m_NumAlphaKeys:keys.length,m_Mode:n.mode===1?1:0,m_ColorSpace:0};
 for(let i=0;i<8;i++){
   const [x,c,a]=keys[i]||[0,"#000000",0];
   const [r,g,b]=[1,3,5].map(j=>parseInt(c.slice(j,j+2),16)/255);
   data["key"+i]={r,g,b,a};
   data["ctime"+i]=data["atime"+i]=Math.round(65535*x);
 }
 return data;
}
export function unityGraph(graph,variables=[],lit=true){
 const unpacked=expand(graph);
 for(const sub of graph.filter(n=>n.type==="Sub Graph")){
   const dx=sub.x-Math.min(...sub.inner.map(a=>a.x)),dy=sub.y-Math.min(...sub.inner.map(a=>a.y));
   for(const a of sub.inner){
     const n=unpacked.find(b=>b.id===a.id);
     n.x+=dx;n.y+=dy;
     n.frame=sub.frame||{id:"sub"+sub.id,name:sub.name||"Sub Graph"};
   }
 }
 const ns=unpacked.filter(n=>n.type!=="Sub Graph"), output=ns.find(n=>n.type==="Output");
 const records=[],groups=new Map(),props=new Map(),sources=new Map(),pending=[],splits=new Map();
 function record(type,data={},version=0){
   const o={m_SGVersion:version,m_Type:"UnityEditor."+type,m_ObjectId:uid(),...data};
   records.push(o);return o;
 }
 const root=record("ShaderGraph.GraphData",{
   m_Properties:[],m_Keywords:[],m_Dropdowns:[],m_CategoryData:[],m_Nodes:[],m_GroupDatas:[],m_StickyNoteDatas:[],m_Edges:[],
   m_VertexContext:{m_Position:xy(output.x,output.y),m_Blocks:[]},
   m_FragmentContext:{m_Position:xy(output.x,output.y+250),m_Blocks:[]},
   m_PreviewData:{serializedMesh:{m_SerializedMesh:'{"mesh":{"instanceID":0}}',m_Guid:""},preventRotation:false},
   m_Path:"ShaderPocket",m_GraphPrecision:1,m_PreviewMode:2,m_OutputNode:ref(),m_SubDatas:[],m_ActiveTargets:[]
 },3);
 const category=record("ShaderGraph.CategoryData",{m_Name:"",m_ChildObjectList:[]});
 root.m_CategoryData.push(ref(category));
 for(const v of variables){
   const kind=v.type==="Float"?"Vector1":v.type;
   const [r,g,b,a]=v.value;
   const val=kind==="Color"?{r,g,b,a}:kind==="Vector1"?r:kind==="Boolean"?!!r:vec(v.value);
   const prop=record("ShaderGraph.Internal."+kind+"ShaderProperty",{
     m_Guid:{m_GuidSerialized:uid().replace(/(.{8})(....)(....)(....)(.*)/,"$1-$2-$3-$4-$5")},
     m_Name:v.name,m_DefaultRefNameVersion:1,m_RefNameGeneratedByDisplayName:v.name,
     m_DefaultReferenceName:"_"+v.key,m_OverrideReferenceName:"_"+v.key,m_GeneratePropertyBlock:true,m_Value:val
   },kind==="Color"?3:1);
   props.set(v.key,[prop,kind==="Color"?"Vector4":kind]);
   root.m_Properties.push(ref(prop));category.m_ChildObjectList.push(ref(prop));
 }
 const urp="Rendering.Universal.ShaderGraph.Universal";
 const sub=record(urp+(lit?"Lit":"Unlit")+"SubTarget",lit?{m_WorkflowMode:1,m_NormalDropOffSpace:0}: {},2);
 const transparent=!!output.links[4]||output.vals[4]<1;
 const target=record(urp+"Target",{m_ActiveSubTarget:ref(sub),m_AllowMaterialOverride:false,m_SurfaceType:+transparent,m_ZTestMode:4,m_ZWriteControl:0,m_AlphaMode:0,m_RenderFace:0,m_AlphaClip:false,m_CastShadows:true,m_ReceiveShadows:true,m_CustomEditorGUI:"",m_SupportVFX:false},1);
 root.m_ActiveTargets.push(ref(target));
 function node(n,cls,attrs={},ver=0){
   const f=n.frame;
   if(f&&!groups.has(f.id)){
     const members=ns.filter(a=>a.frame?.id===f.id);
     const group=record("ShaderGraph.GroupData",{m_Title:f.name,m_Position:xy(Math.min(...members.map(a=>a.x))-16,Math.min(...members.map(a=>a.y))-58)});
     groups.set(f.id,group);root.m_GroupDatas.push(ref(group));
   }
   const o=record("ShaderGraph."+cls,{
     m_Group:ref(groups.get(f?.id)),m_Name:n.type,
     m_DrawState:{m_Expanded:!n.compact,m_Position:{serializedVersion:"2",x:n.x,y:n.y,width:210,height:150}},
     m_Slots:[],synonyms:[],m_Precision:0,m_PreviewExpanded:!n.previewOff,m_PreviewMode:0,m_CustomColors:{m_SerializableColors:[]},...attrs
   },ver);
   root.m_Nodes.push(ref(o));return o;
 }
 function slot(o,id,name,kind,out=false,v=0,stage=3){
   const data={m_Id:id,m_DisplayName:name,m_SlotType:+out,m_Hidden:false,m_ShaderOutputName:name.replace(/\s/g,""),m_StageCapability:stage,m_Labels:[]};
   if(kind==="GradientInput")data.m_Value=data.m_DefaultValue=v;
   else if(!["Texture2DInput","SamplerState","Boolean"].includes(kind)){
     data.m_Value=value(kind,v);data.m_DefaultValue=value(kind);
   }
   if(["Position","Tangent","Normal"].includes(kind))data.m_Space=0;
   if(kind==="ColorRGB")data.m_DefaultColor={r:.5,g:.5,b:.5,a:1};
   o.m_Slots.push(ref(record("ShaderGraph."+kind+"MaterialSlot",data)));
   return {m_Node:ref(o),m_SlotId:id};
 }
 const edge=(from,to)=>root.m_Edges.push({m_OutputSlot:from,m_InputSlot:to});
 function input(n,i,to){
   if(n.links[i])pending.push([n.links[i],n.channels?.[i]||0,to]);
 }
 function split(n,o){
   input(n,0,slot(o,0,"In","DynamicVector"));
   return [..."RGBA"].map((k,i)=>slot(o,i+1,k,"Vector1",true));
 }
 const unsupported=ns.filter(({type:t})=>!math.has(t)&&!inputs.has(t)&&!vectors[t]&&!props.has(t)&&!["Split","Remap","Sample Gradient","Voronoi","Output","Sample Texture 2D"].includes(t));
 if(unsupported.length)throw Error("Unity export · unsupported: "+[...new Set(unsupported.map(n=>n.type))].join(", "));
 for(const n of ns){
   const t=n.type,cls=t.replaceAll(" ","")+"Node",v=n.vals;
   let o,out=[];
   const ins=(i,id,kind,label=ports(n)[i])=>input(n,i,slot(o,id,label,kind,false,v[i]));
   const emit=(id,kind,label="Out")=>out.push(slot(o,id,label,kind,true));
   if(t==="Output")continue;
   if(props.has(t)){
     const [prop,kind]=props.get(t);
     o=node(n,"PropertyNode",{m_Property:ref(prop),m_Name:"Property"});emit(0,kind);
   }else if(inputs.has(t)){
     o=node(n,cls,{m_Space:0,m_OutputChannel:n.mode||0},t==="Position"?1:0);
     if(t==="Time")outs(n).forEach((label,i)=>emit(i,"Vector1",label));
     else emit(0,t==="UV"||t==="Vertex Color"?"Vector4":"Vector3");
   }else if(vectors[t]){
     const d=vectors[t];
     o=node(n,"Vector"+d+"Node",{m_Value:d===1?v[0]:vec(v)});
     for(let i=0;i<d;i++)ins(i,i+1,"Vector1","XYZW"[i]);
     emit(0,"Vector"+d);
   }else if(t==="Split"){
     o=node(n,cls);out=split(n,o);
   }else if(t==="Remap"){
     o=node(n,cls);ins(0,0,"DynamicVector");
     for(const j of [1,2]){
       const i=j*2-1;
       const dst=slot(o,j,j===1?"In Min Max":"Out Min Max","Vector2",false,[v[i],v[i+1]]);
       if(n.links[i]||n.links[i+1]){
         const pair=node({...n,x:n.x-245,y:n.y+180*j,type:"Vector 2"},"Vector2Node");
         input(n,i,slot(pair,1,"X","Vector1",false,v[i]));
         input(n,i+1,slot(pair,2,"Y","Vector1",false,v[i+1]));
         edge(slot(pair,0,"Out","Vector2",true),dst);
       }
     }
     emit(3,"DynamicVector");
   }else if(t==="Voronoi"){
     o=node(n,cls,{m_HashType:1},1);ins(0,0,"UV");ins(1,1,"Vector1");ins(2,2,"Vector1");
     emit(3,"Vector1");emit(4,"Vector1","Cells");
   }else if(t==="Sample Gradient"){
     if(n.links[0])throw Error("Use inline gradient stops for Unity export");
     o=node(n,"SampleGradient",{},1);
     slot(o,0,"Gradient","GradientInput",false,gradient(n));
     ins(1,1,"Vector1");emit(2,"Vector4");
   }else if(t==="Sample Texture 2D"){
     o=node(n,"SampleTexture2DNode",{m_TextureType:n.mode||0});
     ins(0,2,"UV");ins(1,1,"Texture2DInput");ins(2,3,"SamplerState");
     emit(0,"Vector4","RGBA");[..."RGBA"].forEach((k,i)=>emit(i+4,"Vector1",k));
   }else{
     o=node(n,cls);
     const kind=t==="Multiply"?"DynamicValue":"DynamicVector";
     ports(n).forEach((k,i)=>ins(i,i,kind));
     emit(ports(n).length,["Length","Dot Product","Distance"].includes(t)?"Vector1":kind);
   }
   sources.set(n.id,out);
 }
 function block(name,kind,v,i,vertex=false){
   const desc=(vertex?"VertexDescription.":"SurfaceDescription.")+name.replaceAll(" ","");
   const o=node({...output,type:desc},"BlockNode",{m_SerializedDescriptor:desc});
   const to=slot(o,0,name,kind,false,v,vertex?1:2);
   if(i!==null)input(output,i,to);
   (vertex?root.m_VertexContext:root.m_FragmentContext).m_Blocks.push(ref(o));
 }
 block("Position","Position",0,0,true);block("Normal","Normal",[0,0,1],1,true);block("Tangent","Tangent",[1,0,0],2,true);
 block("Base Color","ColorRGB",output.vals[3],3);
 if(lit){
   block("Normal TS","Normal",[0,0,1],null);
   records.at(-1).m_Space=3;
   block("Metallic","Vector1",0,null);block("Smoothness","Vector1",.55,null);
   block("Emission","ColorRGB",0,null);block("Occlusion","Vector1",1,null);
 }
 if(transparent)block("Alpha","Vector1",output.vals[4],4);
 for(const [id,ch,to] of pending){
   const n=ns.find(a=>a.id===id);
   let from=sources.get(id)?.[ch];
   if(!from&&ch>=1&&ch<=4&&["Sample Gradient","Color"].includes(n?.type)){
     if(!splits.has(id)){
       const aux={...n,links:{},type:"Split",x:n.x+240,y:n.y+120};
       const o=node(aux,"SplitNode");
       splits.set(id,split(aux,o));
       edge(sources.get(id)[0],{m_Node:ref(o),m_SlotId:0});
     }
     from=splits.get(id)[ch-1];
   }
   if(!from)throw Error("Unsupported output "+id+" · "+ch);
   edge(from,to);
 }
 return records.map(r=>JSON.stringify(r,null,4)).join("\n\n")+"\n";
}
