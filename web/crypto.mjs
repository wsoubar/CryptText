// CryptText v1: portable authenticated encryption, Web Crypto only.
const PREFIX = 'CRYPT:v1:';
const ITERATIONS = 600_000;
const MAX = 48_000;
const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true});
const aad = enc.encode(PREFIX);
function encode(bytes) {
  let s = '';
  for (let i=0;i<bytes.length;i+=8192) s += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
function decode(s) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(s) || s.length % 4) throw Error('Formato inválido.');
  const b = Uint8Array.from(atob(s), c => c.charCodeAt(0));
  if (encode(b)!==s) throw Error('Formato inválido.');
  return b;
}
async function key(password,salt) {
  if (typeof password !== 'string' || !password || password.length > 4096) throw Error('Senha inválida.');
  const bytes = enc.encode(password);
  try {
    const base = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
    return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  } finally { bytes.fill(0); }
}
export async function encrypt(text,password) {
  const bytes = enc.encode(text);
  try {
    if (!bytes.length || bytes.length>MAX) throw Error('Texto vazio ou acima de 48.000 bytes.');
    if ([...password].length<12) throw Error('Use ao menos 12 caracteres; prefira seis palavras aleatórias.');
    const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
    const k=await key(password,salt);
    const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},k,bytes));
    const out=new Uint8Array(28+ciphertext.length);
    out.set(salt);out.set(iv,16);out.set(ciphertext,28);
    return PREFIX+encode(out);
  } finally { bytes.fill(0); }
}
export async function decrypt(text,password) {
  text=text.trim();
  if (!text.startsWith(PREFIX) || text.length>PREFIX.length+Math.ceil((MAX+44)/3)*4) throw Error('Formato ou versão incompatível.');
  const b=decode(text.slice(PREFIX.length));
  if(b.length<45 || b.length>MAX+44) throw Error('Bloco inválido.');
  const salt=b.slice(0,16),iv=b.slice(16,28);
  const k=await key(password,salt);
  let bytes;
  try {
    bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},k,b.slice(28)));
    return dec.decode(bytes);
  } catch { throw Error('Senha incorreta ou conteúdo adulterado.'); }
  finally { bytes?.fill(0); }
}
