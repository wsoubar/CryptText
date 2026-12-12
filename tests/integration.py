"""Requires Python playwright and pexpect, Chromium and Node 24."""
from pathlib import Path
import os, subprocess, tempfile, time
import pexpect
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
pw='frase teste exclusiva com 12345'
plain='Olá, S23! 🔐\nSegunda linha.'
def cli(mode,source,out):
    p=pexpect.spawn('node',[str(root/'cli/crypttext.ts'),mode,str(source),str(out)],encoding='utf-8',timeout=15)
    p.expect('Senha mestra:');p.sendline(pw)
    if mode=='encrypt':
        p.expect('Confirme a senha:');assert pw not in p.before;p.sendline(pw)
    p.expect(pexpect.EOF)
    assert pw not in p.before
    p.close()
    assert p.exitstatus==0, (p.exitstatus,p.before)
def wait_message(page,expected):
    # Polling via CDP: wait_for_function usa eval(), bloqueado pela CSP da página.
    for _ in range(200):
        if page.text_content('#message')==expected: return
        page.wait_for_timeout(50)
    raise AssertionError(f"mensagem {expected!r} não chegou (atual: {page.text_content('#message')!r})")
def check_layout(page):
    assert page.evaluate("""() => {
        const panel = document.querySelector('main > section').getBoundingClientRect();
        const actions = document.querySelector('.actions').getBoundingClientRect();
        const footer = document.querySelector('footer').getBoundingClientRect();
        const about = document.querySelector('.about').getBoundingClientRect();
        return actions.bottom <= panel.bottom && panel.bottom <= footer.top
            && footer.bottom <= about.top && document.documentElement.scrollWidth <= innerWidth;
    }"""), 'formulário, rodapé ou seção Sobre fora do lugar'
with tempfile.TemporaryDirectory() as d:
    d=Path(d);(d/'original').write_text(plain)
    cli('encrypt',d/'original',d/'cli-encrypted')
    cli('decrypt',d/'cli-encrypted',d/'cli-decrypted')
    assert (d/'cli-decrypted').read_text()==plain
    server=subprocess.Popen(['python3','-m','http.server','8765','--bind','127.0.0.1','--directory',str(root/'web')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.5)
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':360,'height':800})
            page.goto('http://127.0.0.1:8765/')
            page.click('#dec');page.fill('#source',(d/'cli-encrypted').read_text());page.fill('#password',pw);page.click('#run')
            wait_message(page,'Concluído.')
            assert page.input_value('#result')==plain
            assert page.input_value('#password')==''
            assert page.evaluate('document.documentElement.scrollHeight <= innerHeight'),'dec 360x800 rola na vertical'
            page.click('#enc');page.fill('#source',plain);page.fill('#password',pw);page.fill('#confirm',pw);page.click('#run')
            wait_message(page,'Concluído.')
            (d/'web-encrypted').write_text(page.input_value('#result'))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.evaluate('document.documentElement.scrollHeight <= innerHeight'),'enc 360x800 rola na vertical'
            page.click('#clear');assert page.input_value('#result')==''
            for height in (800, 684, 560):
                page.set_viewport_size({'width':360,'height':height})
                check_layout(page)
                page.locator('.about summary').click()
                check_layout(page)
                page.locator('.about-body p').last.scroll_into_view_if_needed()
                assert page.evaluate("document.querySelector('.about-body').getBoundingClientRect().bottom <= innerHeight")
                page.locator('.about summary').click()
                check_layout(page)
            dp=browser.new_page(viewport={'width':1280,'height':720});dp.goto('http://127.0.0.1:8765/')
            assert dp.evaluate('document.documentElement.scrollHeight <= innerHeight'),'desktop 1280x720 rola na vertical'
            a=dp.locator('#source').bounding_box();b=dp.locator('#result').bounding_box()
            assert b['x']>a['x'] and abs(b['y']-a['y'])<2,'desktop: origem/resultado não estão lado a lado'
            dp.emulate_media(color_scheme='dark');assert dp.evaluate('getComputedStyle(document.documentElement).backgroundColor')=='rgb(0, 0, 0)','tema escuro não é preto'
            dp.emulate_media(color_scheme='light');assert dp.evaluate('getComputedStyle(document.documentElement).backgroundColor')=='rgb(236, 236, 241)','tema claro não é cinza bem claro'
            dp.emulate_media(color_scheme='dark');dp.click('#themeToggle')
            assert dp.evaluate('document.documentElement.dataset.theme')=='light','botão não ativou tema claro'
            assert dp.evaluate('getComputedStyle(document.documentElement).backgroundColor')=='rgb(236, 236, 241)','tema manual claro não prevaleceu sobre o sistema'
            assert dp.evaluate("localStorage.getItem('crypttext-theme')")=='light','preferência de tema não foi salva'
            dp.reload();assert dp.evaluate('getComputedStyle(document.documentElement).backgroundColor')=='rgb(236, 236, 241)','tema manual não persistiu após reload'
            dp.locator('details.about summary').click();assert 'localStorage' in dp.text_content('details.about'),'seção sobre/privacidade sem aviso de localStorage'
            check_layout(dp)
            dp.close()
            browser.close()
        cli('decrypt',d/'web-encrypted',d/'web-decrypted')
        assert (d/'web-decrypted').read_text()==plain
        print('PASS: CLI roundtrip, CLI → web, web → CLI, limpeza, viewport 360px e ajuste à tela.')
    finally:
        server.terminate();server.wait()
