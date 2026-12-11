from pathlib import Path
import tempfile, pexpect, subprocess
root=Path(__file__).resolve().parents[1]
pw='frase teste exclusiva com 12345'
plain='Olá, S23! 🔐\nSegunda linha.'
def cli(mode,source,out):
    p=pexpect.spawn('node',[str(root/'cli/crypttext.ts'),mode,str(source),str(out)],encoding='utf-8',timeout=15)
    p.expect('Senha mestra:');p.sendline(pw)
    if mode=='encrypt':
        p.expect('Confirme a senha:');assert pw not in p.before;p.sendline(pw)
    p.expect(pexpect.EOF);assert pw not in p.before;p.close();assert p.exitstatus==0
with tempfile.TemporaryDirectory() as d:
    d=Path(d);(d/'original').write_text(plain)
    cli('encrypt',d/'original',d/'cipher')
    cli('decrypt',d/'cipher',d/'original2')
    assert (d/'original2').read_text()==plain
    code="import {encrypt,decrypt} from './web/crypto.mjs'; import {readFileSync,writeFileSync} from 'node:fs'; const [d,pw]=process.argv.slice(1); const t=await decrypt(readFileSync(d+'/cipher','utf8'),pw); writeFileSync(d+'/web-cipher',await encrypt(t,pw));"
    subprocess.run(['node','--input-type=module','-e',code,str(d),pw],cwd=root,check=True)
    cli('decrypt',d/'web-cipher',d/'original3')
    assert (d/'original3').read_text()==plain
print('PASS: CLI interativa, senha sem eco, CLI ↔ módulo web compartilhado.')
