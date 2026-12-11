#!/usr/bin/env node
import {encrypt,decrypt} from '../web/crypto.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {stdin,stderr,stdout} from 'node:process';
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';

async function secret(label:string):Promise<string>{
  // Explicit terminal only: no password in arguments, environment or history.
  if(!stdin.isTTY || !stderr.isTTY) throw Error('Execute em um terminal interativo para informar a senha.');
  const sink=new Writable({write(_chunk,_encoding,cb){cb();}});
  const rl=createInterface({input:stdin,output:sink,terminal:true,historySize:0});
  stderr.write(label);
  try{return await new Promise<string>((resolve,reject)=>{
    rl.once('SIGINT',()=>reject(Error('Cancelado.')));
    rl.once('close',()=>reject(Error('Entrada encerrada.')));
    rl.question('',resolve);
  });}finally{rl.close();stderr.write('\n');}
}
async function main(){
 const [mode,file,out,...extra]=process.argv.slice(2);
 if(mode==='--help'||!mode){stdout.write('Uso: node cli/crypttext.ts encrypt|decrypt entrada.txt [saida.txt]\nSenha solicitada sem eco; saída padrão se omitida.\n');return;}
 if(!['encrypt','decrypt'].includes(mode)||!file||extra.length)throw Error('Uso inválido. Consulte --help.');
 let input=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await readFile(file));
 let pw=await secret('Senha mestra: ');
 try{
  if(mode==='encrypt'&&pw!==await secret('Confirme a senha: '))throw Error('As senhas não coincidem.');
  const result=await (mode==='encrypt'?encrypt:decrypt)(input,pw);
  if(out){await writeFile(out,result,{flag:'wx',mode:0o600});stderr.write('Arquivo criado.\n');}
  else stdout.write(result);
 }finally{pw='';input='';}
}
main().catch(e=>{stderr.write('Erro: '+e.message+'\n');process.exitCode=1;});
