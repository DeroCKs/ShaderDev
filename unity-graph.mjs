import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {unityGraph} from "../src/unity-graph.js";
import {makeNode} from "../src/catalog.js";
const src=JSON.parse(readFileSync(new URL("../examples/Solar-Scarab.json",import.meta.url)));
const {nodes}=JSON.parse(src.graph);
function check(graph,lit) {
  const objs=unityGraph(graph,[],lit).trim().split(/\n\n/).map(x=>JSON.parse(x));
  const root=objs[0], by=new Map(objs.map(o=>[o.m_ObjectId,o]));
  assert.equal(by.size,objs.length);
  const resolve=r=>by.get(r.m_Id);
  const target=resolve(root.m_ActiveTargets[0]);
  assert.ok(resolve(target.m_ActiveSubTarget).m_Type.endsWith(lit?"UniversalLitSubTarget":"UniversalUnlitSubTarget"));
  for (const e of root.m_Edges) {
    for(const [s,t] of [[e.m_OutputSlot,1],[e.m_InputSlot,0]]) {
      const slots=resolve(s.m_Node).m_Slots.map(resolve);
      assert.equal(slots.filter(x=>x.m_Id===s.m_SlotId&&x.m_SlotType===t).length,1);
    }
  }
  return root;
}
for(const lit of [false,true]){
 const root=check(nodes,lit);
 assert.equal(root.m_Edges.length,51);
 assert.equal(root.m_GroupDatas.length,7);
}
const gradient=makeNode("Sample Gradient",1), output=makeNode("Output",2);
output.links={3:1,4:1};output.channels={4:4};
assert.equal(check([gradient,output],false).m_Edges.length,3);
assert.throws(()=>unityGraph([makeNode("Custom Function",1),output]),/unsupported/);
console.log("Unity MultiJson structure passed. Unity Editor import requires a separate check.");
