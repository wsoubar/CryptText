# Crypt:It 0.1
Criptografia local de textos para guardar em Google Keep, Drive ou outro repositório.
Web estática (HTML/CSS/JavaScript) e CLI TypeScript (Node 24+), com módulo criptográfico compartilhado. Sem dependências de execução adicionais.

## Pré-requisitos

### Aplicação web — execução local
- Navegador moderno com suporte à Web Crypto API (Chrome, Edge, Firefox ou equivalente).
- Servidor HTTP estático local. O exemplo deste README utiliza Python 3, mas qualquer servidor estático equivalente pode ser utilizado.
- Acesso por `http://localhost` (contexto seguro) ou HTTPS. A abertura direta por `file://` não é recomendada.
- Não exige Node.js, backend, banco de dados, Docker ou bibliotecas adicionais.

### Aplicação de terminal (CLI)
- Node.js 24 ou superior, com suporte à execução nativa de TypeScript e à Web Crypto API.
- Terminal interativo para informar a senha mestra sem eco.
- Arquivo de entrada em UTF-8 e, quando informado, caminho de saída gravável cujo arquivo ainda não exista.
- Não exige Python, navegador, npm install ou dependências adicionais.

### Publicação no GitHub Pages
- Repositório com GitHub Pages disponível e origem de publicação configurada para os arquivos estáticos da pasta `web/` (via workflow ou outra origem compatível).
- HTTPS habilitado para uso da Web Crypto API.
- Navegador moderno para acesso à aplicação.
- Não exige Python, Node.js, servidor próprio, Docker ou banco de dados em produção.
- Publicação ativa via GitHub Actions (`.github/workflows/pages.yml`) em https://crypt-it.wsoubar.com.br/ (também acessível em https://wsoubar.github.io/crypt-it/) — cada push na `main` publica o site após a aprovação dos testes unitários, de interface simulada e da CLI. No plano gratuito, o Pages exige repositório público.

### Testes
- Testes unitários e de interface simulada: Node.js 24+.
- Testes da CLI: Python 3 e biblioteca `pexpect`, além do Node.js.
- Testes de integração em navegador: Python 3, `pexpect`, `playwright`, Chromium funcional e Node.js.
- A variável de ambiente `CHROMIUM` pode indicar o caminho do executável do navegador.

Verificação do ambiente (Ubuntu):

```bash
node --version
python3 --version
```

Instalação opcional das dependências de testes Python, em ambiente virtual:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install pexpect playwright
```

Para o teste em navegador, instale também um Chromium funcional e configure `CHROMIUM` se ele não estiver em `/usr/bin/chromium`.

## Web
Na raiz:
```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```
Abra http://localhost:8080. Funciona sem internet com os arquivos locais. Não abra index.html via file:// (módulos podem ser bloqueados).
Para GitHub Pages, publique o conteúdo da pasta web, em HTTPS. Não há service worker nesta versão; a versão hospedada requer carregamento da página antes do uso. Não há chamadas de API nem telemetria; a única gravação local é a preferência de tema (claro/escuro) no localStorage. Nenhum texto ou senha é salvo.
Digite o texto, a senha mestra e sua confirmação, clique em criptografar e copie o bloco inteiro para Keep. Para recuperar, selecione Descriptografar, cole o bloco e informe a senha. O ícone de olho ao lado dos campos de senha mostra/oculta o digitado e volta a ocultar ao concluir ou limpar. O ícone de sol/lua no cabeçalho alterna o tema claro/escuro: sem escolha manual, o tema segue o sistema operacional; a escolha manual é lembrada neste navegador. A página usa uma coluna no celular e mostra origem e resultado lado a lado em telas largas. Quando a altura disponível é insuficiente, a página rola para manter todos os controles acessíveis.

## CLI
```bash
node cli/crypttext.ts --help
node cli/crypttext.ts encrypt original.txt cifrado.txt
node cli/crypttext.ts decrypt cifrado.txt recuperado.txt
```
A senha é pedida interativamente, sem eco. Não é aceita como argumento. O arquivo de saída deve ser novo (não há sobrescrita); se omitido, o resultado é escrito em stdout. Cuidado: arquivos de entrada/saída em texto claro, terminal, área de transferência, backups e histórico podem deixar dados expostos. Não usar em máquinas não confiáveis. Node 24 executa TypeScript nativamente; esta versão não inclui verificação estática de tipos.

## Formato v1
O limite por texto original é de 48.000 bytes em UTF-8, tanto na web quanto na CLI. O serviço de notas pode impor seu próprio limite ao bloco cifrado.

CRYPT:v1:<Base64(salt || nonce || ciphertext || tag)>
- Salt aleatório: 16 bytes; nonce aleatório: 12 bytes.
- PBKDF2-HMAC-SHA-256: 600.000 iterações, chave de 256 bits.
- AES-256-GCM: tag de autenticação de 128 bits, AAD ASCII CRYPT:v1:.
- Parâmetros fixos associados à versão v1; não serão alterados em futuras versões do formato.
- O nome de exibição do app é Crypt:It, mas o prefixo `CRYPT:v1:` é o identificador do formato: blocos gerados continuam válidos independentemente da marca.
- Privacidade por desenho: tudo é processado localmente no navegador — nenhum texto, senha ou metadado é enviado ou guardado; a única gravação local é a preferência de tema no localStorage. A própria página traz uma seção "Sobre, privacidade e segurança" com estes avisos.
- Senha UTF-8, sensível a maiúsculas e espaços, sem normalização Unicode; nenhuma chave é persistida.
- O Base64 é apenas transporte, não criptografia.
- A senha precisa de 12 caracteres no mínimo, mas recomenda-se seis ou mais palavras escolhidas de forma realmente aleatória. Uma senha fraca continua vulnerável a tentativas offline.
- O formato é próprio e documentado, não é OpenPGP. Mantenha cópia do projeto e dos textos cifrados. Sem senha não há recuperação.
- Não use títulos sensíveis no Keep. As notas anteriores em texto aberto não são apagadas ou protegidas retroativamente.
- A aplicação não elimina cópias feitas pelo navegador, extensões, sistema ou área de transferência; JavaScript não garante apagamento de memória. Para dados de alto risco, prefira uma ferramenta consolidada e auditada ou uma cópia local verificada. O código não passou por auditoria independente.
- Hospedagem serve código executável: uma atualização maliciosa pode capturar segredos. Use apenas versão verificada e mantenha cópias offline.

## Testes
```bash
node --test tests/*.test.mjs
python3 tests/cli-flow.py
python3 tests/integration.py
```
Os testes Python requerem pexpect; o terceiro também requer playwright e Chromium (CHROMIUM pode apontar para o executável). Teste web-flow usa DOM simulado; não substitui teste em navegador real.

## Licença

[MIT](LICENSE).
