<p align="center">
  <img src="logo.png" alt="Flame Wolf Channels" width="160" />
</p>

<h1 align="center">Flame Wolf Channels</h1>

<p align="center">
  <a href="README.md">English</a> · <b>Português (Brasil)</b>
</p>

<p align="center">
  <a href="https://github.com/sponsors/Lobow"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="48" /></a>
</p>

Workspace desktop de web apps: reúna Gmail, WhatsApp, Slack, Teams, Notion e qualquer site em uma
única janela, com **várias contas Google logadas ao mesmo tempo**, cada uma em uma sessão de
navegador isolada.

| Camada | Tecnologia |
| --- | --- |
| Shell desktop | Electron 45 (TypeScript) → `.exe` (Windows), `.app`/`.dmg` (macOS), `.AppImage` (Linux) |
| Interface | Angular 22 (standalone, signals, zoneless) |
| Backend | Go ≥ 1.24, só biblioteca padrão |
| Armazenamento | Arquivo JSON local + fotos das contas, na pasta de dados do usuário |

## Funcionalidades

- **Contas (identidades)** com nome, e-mail, cor e **foto** opcional. Cada conta tem uma partição de
  navegador persistente própria (cookies, armazenamento e cache), então dá para entrar em uma conta
  Google diferente em cada uma.
- **Web apps por conta**: catálogo com 24 apps (Google Workspace, WhatsApp, Telegram, Slack, Discord,
  Teams, Outlook, Notion, GitHub, Claude…) com ícones das marcas, ou qualquer URL `https`.
  - *Sessão da conta*: o app compartilha o login da conta (faça login no Google uma vez e use Gmail, Drive e Agenda).
  - *Sessão isolada* 🔒: o app tem login próprio, por exemplo um segundo WhatsApp na mesma conta.
- **Contador de não lidas** por app e por conta, badge no dock/barra de tarefas e na bandeja.
- **12 temas** (padrão: *Graphite*). O tema estiliza só a interface do app; os web apps mantêm as cores
  do próprio site. A *Aparência dos web apps* (Claro, Sistema ou Escuro) controla o
  `prefers-color-scheme` que os sites recebem.
- **Idiomas**: português (Brasil) e inglês, ou *Automático* para seguir o sistema operacional.
- Não perturbe, silenciar e notificações por app, barra lateral compacta, carregamento sob demanda,
  reordenar com arrastar e soltar, atalhos `Ctrl/Cmd + 1…9`, ícone na bandeja, instância única.
- Excluir uma conta (ou um app isolado) **apaga do disco** todos os dados de sessão correspondentes.

## Como usar

1. **Crie uma conta** no botão **+** da barra da esquerda. Dê um nome (ex.: *Pessoal*, *Trabalho*), um
   e-mail opcional, uma cor e, se quiser, uma foto.
2. **Adicione web apps** em *Adicionar app*, na barra lateral. Escolha um do *Catálogo* ou informe
   qualquer URL `https` em *Personalizado*, e escolha entre *Sessão da conta* e *Sessão isolada*.
3. **Faça login** dentro do web app como faria no navegador. A sessão fica salva para aquela conta.
4. **Alterne** entre contas na barra da esquerda e entre apps na barra lateral (ou `Ctrl/Cmd + 1…9`).
5. **Clique com o botão direito** em um app para editar, silenciar, ligar/desligar notificações,
   desativar ou remover. Dê duplo clique (ou botão direito) em uma conta para editá-la, trocar a foto
   ou excluí-la.
6. Abra as **Configurações** (ícone de engrenagem) para escolher idioma, tema, aparência dos web apps
   e opções gerais.

### Onde ficam seus dados

Tudo fica no seu computador, na pasta de dados do usuário (acessível só pelo seu usuário):

| Sistema | Pasta |
| --- | --- |
| Linux | `~/.config/Flame Wolf Channels/` |
| Windows | `%APPDATA%\Flame Wolf Channels\` |
| macOS | `~/Library/Application Support/Flame Wolf Channels/` |

- `data/database.json`: contas, web apps e configurações.
- `data/avatars/<id-da-conta>.png`: fotos das contas.
- `Partitions/`: sessões de navegador (cookies, logins) de cada conta e app isolado.

Para começar do zero, feche o app e apague essa pasta (isso desloga todas as contas).

## Desenvolvimento

### Pré-requisitos

- Node.js ≥ 22
- Go ≥ 1.24
- Python 3 com Pillow, só para regerar os ícones (`npm run icons`)

### Comandos

```bash
git clone https://github.com/Lobow/FlameWolfChannels.git
cd FlameWolfChannels

npm run setup          # instala dependências do frontend e do desktop
npm run dev            # backend + ng serve + Electron com reload do Angular
npm start              # build completo e abre o app (modo produção)
npm test               # go vet + go test + testes do Angular (vitest)
npm run icons          # regera todos os ícones a partir do logo.png

npm run dist:linux     # release/*.AppImage  (x64 + arm64)
npm run dist:win       # release/*.exe       (instalador NSIS + portable)
npm run dist:mac       # release/*.app/.dmg  (x64 + arm64)
```

No `npm run dev`, abra as ferramentas de desenvolvedor com `Ctrl+Shift+I` (ou *Exibir → Toggle
Developer Tools*; aperte `Alt` para mostrar a barra de menu). Elas ficam desativadas no app empacotado.

> **Empacotamento por SO**: o AppImage é gerado no Linux. O `.exe` é gerado melhor no Windows (ou no
> Linux com Wine). O `.app`/`.dmg` precisa de macOS, e para distribuir é preciso assinar e notarizar.

### Estrutura do projeto

```text
backend/    API em Go (Clean Architecture): domain → usecase → interfaces/httpapi, adaptadores em infrastructure
frontend/   Interface Angular: core (i18n, models, repositories, state), features, shared/ui
desktop/    Processo main do Electron, preload, políticas de segurança, bandeja, gerenciador do backend
scripts/    execução em dev, cross-compile do Go, gerador de ícones
```

A interface nunca fala direto com o backend: as requisições passam pelo processo main do Electron, por
um canal IPC validado, que as repassa ao backend Go em `127.0.0.1` com um token secreto por execução.

### Segurança, em resumo

- Renderer com `sandbox`, `contextIsolation`, sem `nodeIntegration` e CSP estrita, servido pelo
  protocolo privilegiado `app://renderer`.
- Os web views nunca recebem preload nem Node, só aceitam as partições do próprio app e URLs `http(s)`;
  as páginas de login ficam no app e os demais links abrem no navegador padrão.
- O backend escuta só em loopback, com token aleatório de 256 bits, verificação de `Host` contra DNS
  rebinding, decodificação estrita de JSON e limite de tamanho das requisições.
- Pasta de dados `0700`, arquivos `0600`, escrita atômica. As fotos das contas são decodificadas e
  regravadas antes de serem salvas.

### Como estender

- **App no catálogo**: `backend/internal/infrastructure/catalog/apps.go` (mais o ícone da marca em
  `frontend/src/app/shared/ui/brand-icons.ts` e os textos em `frontend/src/app/core/i18n/translations.ts`).
- **Tema**: `backend/internal/infrastructure/catalog/themes.go`.
- **Idioma**: adicione um dicionário em `frontend/src/app/core/i18n/translations.ts` (o compilador
  lista as chaves que faltam), libere o código em `backend/internal/domain/settings.go` e adicione os
  textos do shell em `desktop/src/main/i18n.ts`.

## Apoie

Se o Flame Wolf Channels é útil para você, dá para apoiar o desenvolvimento:

<a href="https://github.com/sponsors/Lobow"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="48" /></a>

## Créditos

- Ícones de marcas: [UIcons by Flaticon](https://www.flaticon.com/uicons).
