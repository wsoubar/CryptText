# Crypt:It — instruções para agentes

Criptografia local de textos (AES-256-GCM + PBKDF2-HMAC-SHA-256 via Web Crypto API). Dois frontends compartilham um único módulo criptográfico; sem backend, sem dependências, sem build.

## Estrutura

- `web/crypto.mjs` — módulo criptográfico compartilhado (exporta `encrypt`/`decrypt`). **É importado pela web (`web/app.mjs`) e pela CLI (`cli/crypttext.ts`).** Alterações aqui afetam os dois.
- `web/index.html`, `web/app.mjs`, `web/style.css` — UI estática.
- `web/style.css` usa variáveis CSS com dois temas: escuro (preto/azul) é o padrão em `:root`; claro (cinza/roxo) entra via `@media (prefers-color-scheme: light)`. A escolha manual grava `data-theme` em `<html>` (vence a media query pela especificidade) e persiste em `localStorage['crypttext-theme']` — a única escrita local do app. Ao mudar uma cor, altere nos três lugares.
- `cli/crypttext.ts` — CLI em TypeScript executada nativamente pelo Node 24+ (sem `tsc`, sem typecheck, sem `package.json`). Não há `npm install` neste repo.

## Comandos

```bash
# Web local (nunca abrir via file:// — módulos ES e Web Crypto exigem contexto seguro)
python3 -m http.server 8080 --bind 127.0.0.1 --directory web

# CLI (senha pedida interativamente, sem eco; saída omitida = stdout)
node cli/crypttext.ts encrypt entrada.txt [saida.txt]
node cli/crypttext.ts decrypt entrada.txt [saida.txt]

# Testes — ordem e pré-requisitos importam (ver abaixo)
node --test tests/*.test.mjs
python3 tests/cli-flow.py
python3 tests/integration.py
```

Pré-requisitos de teste: Node 24+ para tudo; `pexpect` (pip) para os dois testes Python; `playwright` + Chromium para `integration.py` (caminho via variável `CHROMIUM`, padrão `/usr/bin/chromium`). O `integration.py` sobe o próprio servidor HTTP na porta 8765 — não rode outro servidor nessa porta em paralelo.

## Restrições que não podem ser quebradas

- **Formato v1 é fixo e versionado** (`CRYPT:v1:<Base64(salt 16B || nonce 12B || ciphertext || tag 16B)>`, PBKDF2 600.000 iterações, AES-256-GCM, AAD = `CRYPT:v1:`). Mudar qualquer parâmetro quebra a leitura de blocos já gerados — só em uma nova versão (`v2`) com migração.
- Limites em `web/crypto.mjs`: texto ≤ 48.000 bytes UTF-8, senha 12–4096 caracteres, decodificação estrita (rejeita Base64 não-canônico).
- Senha **nunca** por argumento de CLI, variável de ambiente ou arquivo: apenas TTY interativo sem eco (`cli/crypttext.ts::secret`). A saída da CLI usa `flag: 'wx'` (não sobrescreve) e modo `0o600`.
- Buffers de senha/texto são zerados em blocos `finally` — preserve esse padrão ao tocar no módulo cripto.
- CSP estrita em `web/index.html` (`default-src 'none'`, `script-src 'self'`): nada de recursos externos, inline scripts ou chamadas de rede na web.

## Notas

- `tests/web-flow.test.mjs` usa DOM simulado: valida o fluxo da UI, mas **não** substitui o teste em navegador real (`integration.py`), que também verifica interoperabilidade CLI ↔ web nos dois sentidos.
- O teste de integração em navegador roda com o Chromium do cache do Playwright via `CHROMIUM` (ver `PROGRESSO.md`), incluindo asserções de ajuste à tela e de tema (escuro/claro/manual persistido).
- Código propositalmente mínimo/seco (uma linha por função em vários arquivos). Mantenha o estilo ao editar; comentários são raros e só onde há razão de segurança.
- Documentação de uso e ameaças (o que o app não protege: área de transferência, extensões, hospedagem comprometida) está em `README.md` — não duplique aqui.
- O layout usa `main{min-height:100dvh}` e preserva a altura mínima do formulário. Se faltar espaço ou a seção Sobre for expandida, a página pode rolar. O `integration.py` verifica o ajuste à tela e a ausência de sobreposição. Grade de duas colunas em `≥760px`; modo compacto em alturas `≤740px`.
- Marca de exibição é **Crypt:It**; nomes de arquivo/diretório antigos (`cli/crypttext.ts`, pasta do repo) foram mantidos de propósito. Não confundir marca com o prefixo de formato `CRYPT:v1:`.
