import {encrypt,decrypt} from './crypto.mjs';
const $=id=>document.getElementById(id);
let mode='enc',busy=false;
const fields=['source','password','confirm','result'];
const passFields=[['password','passwordToggle'],['confirm','confirmToggle']];
function passVisible(inputId,btnId,show){const b=$(btnId);$(inputId).type=show?'text':'password';b.className=show?'togglepass on':'togglepass';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');}
function lockPass(){for(const [i,b] of passFields)passVisible(i,b,false);}
for(const [i,b] of passFields)$(b).addEventListener('click',()=>passVisible(i,b,$(i).type==='password'));
function message(s,error=false){$('message').textContent=s;$('message').className=error?'error':'';}
function clear(){for(const id of fields)$(id).value='';$('copy').disabled=true;message('');lockPass();}
function select(m){if(busy)return;mode=m;clear();for(const id of ['enc','dec'])$(id).setAttribute('aria-pressed',String(id===m));$('confirmWrap').hidden=$('confirmLabel').hidden=m==='dec';$('sourceLabel').textContent=m==='enc'?'Texto original':'Bloco CRYPT';$('resultLabel').textContent=m==='enc'?'Resultado criptografado':'Texto original';$('run').textContent=m==='enc'?'Criptografar texto':'Descriptografar texto';}
for(const m of ['enc','dec'])$(m).addEventListener('click',()=>select(m));
$('clear').addEventListener('click',()=>{if(!busy)clear();});
$('run').addEventListener('click',async()=>{
 if(busy)return;busy=true;$('result').value='';$('copy').disabled=true;
 for(const id of ['enc','dec','source','password','passwordToggle','confirm','confirmToggle','run','clear'])$(id).disabled=true;
 message('Processando...');
 try{
  if(!globalThis.crypto?.subtle)throw Error('Abra em HTTPS ou localhost.');
  if(mode==='enc'&&$('password').value!==$('confirm').value)throw Error('As senhas não coincidem.');
  $('result').value=await (mode==='enc'?encrypt:decrypt)($('source').value,$('password').value);
  $('copy').disabled=false;message('Concluído.');
  $('source').value='';
 }catch(e){message(e.message,true);}
 finally{$('password').value=$('confirm').value='';lockPass();busy=false;for(const id of ['enc','dec','source','password','passwordToggle','confirm','confirmToggle','run','clear'])$(id).disabled=false;}
});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('result').value);message('Copiado. Limpe o histórico da área de transferência se necessário.');}catch{$('result').select();message('Selecione e copie manualmente.');}});
