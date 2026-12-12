import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encrypt,decrypt} from '../web/crypto.mjs';
const nodes=new Map();
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{value:'',disabled:false,hidden:false,textContent:'',setAttribute(){},addEventListener(e,f){this[e]=f;}});return nodes.get(id);}};
await import('../web/app.mjs');
const $=id=>document.getElementById(id);
const pw='senha de teste aleatória 12345';
test('clicar no modo ativo preserva a entrada',()=>{
 for(const mode of ['enc','dec']){
  $(mode).click();
  $('source').value='rascunho de teste';
  $('password').value=pw;
  $(mode).click();
  assert.equal($('source').value,'rascunho de teste');
  assert.equal($('password').value,pw);
 }
 $('clear').click();
});
test('núcleo → interface → núcleo, confirmação e limpeza',async()=>{
 const plain='Olá 🔐\nTeste';
 $('dec').click();$('source').value=await encrypt(plain,pw);$('password').value=pw;await $('run').click();
 assert.equal($('result').value,plain);assert.equal($('password').value,'');
 $('enc').click();$('source').value=plain;$('password').value=pw;$('confirm').value='errada';await $('run').click();
 assert.equal($('message').textContent,'As senhas não coincidem.');
 $('password').value=$('confirm').value=pw;await $('run').click();
 assert.equal(await decrypt($('result').value,pw),plain);assert.equal($('source').value,'');
 $('clear').click();assert.equal($('result').value,'');assert.equal($('copy').disabled,true);
});
