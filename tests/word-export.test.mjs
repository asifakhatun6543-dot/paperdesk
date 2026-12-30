import test from 'node:test'
import assert from 'node:assert/strict'
import {wordText,repairWordDrawings,orderRunProperties} from '../dist/word-runs.js'

test('DOCX exports repair duplicate image IDs without taking later valid IDs',()=>{
 const nodes=['1','1','3','1','02','4294967296','bad'].map(id=>({attributes:{id}}))
 nodes.push({})
 assert.equal(repairWordDrawings(nodes),true)
 const ids=nodes.map(n=>Number(n.attributes.id))
 assert.deepEqual(ids,[1,4,3,5,2,6,7,8])
 assert.equal(repairWordDrawings(nodes),false)
 assert.equal(repairWordDrawings([]),false)
})
test('Word XML keeps accented and supplementary characters while removing invalid controls',()=>{
 assert.equal(wordText('\0A & B\tঅসমীয়া ✓\f\né𝄞\ud800\udfff\uffff'), 'A & B\tঅসমীয়া ✓\né𝄞\ud800\udfff')
 assert.equal(wordText('a\udfff \ud800b'),'a b')
})
test('Word formatting remains in schema order when the font is changed last',()=>{
 const props={elements:['sz','color','b','i','rFonts','lang'].map(s=>({name:'w:'+s}))}
 orderRunProperties(props)
 assert.deepEqual(props.elements.map(n=>n.name),['w:rFonts','w:b','w:i','w:color','w:sz','w:lang'])
})

test('Old image exports get names and drop empty titles even on a single page',()=>{
 const nodes=[{attributes:{id:'1',name:'',title:'',descr:''}},{attributes:{id:'2',name:'Map',title:'Route'}}]
 assert.equal(repairWordDrawings(nodes),true)
 assert.deepEqual(nodes[0].attributes,{id:'1',name:'Picture 1',descr:''})
 assert.deepEqual(nodes[1].attributes,{id:'2',name:'Map',title:'Route'})
 assert.equal(repairWordDrawings(nodes),false)
})
