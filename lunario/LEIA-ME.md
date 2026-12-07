# Lunário — almanaque do céu com alertas

Produzido por Marcella Barreto.

## O que tem aqui

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app: Lua de hoje, agenda do céu, fichas dos eventos, alertas e guia |
| `astronomy.min.js` | Biblioteca astronomy-engine (Don Cross, licença MIT): iluminação real da Lua no desenho |
| `moon.js` | Datas das fases e idade da Lua (algoritmo de Jean Meeus) |
| `dados/2026.json` … `2036.json` | Todos os eventos já calculados, um arquivo por ano |
| `calendarios/*.ics` | Um calendário por tipo de evento (+ `tudo.ics`), com alerta às 8h |
| `config.js` | Onde você cola o App ID do OneSignal |
| `sw.js` | Service worker: deixa o app offline e recebe as notificações |
| `manifest.webmanifest`, `icons/`, `img/` | Ícone, nome e fundo do app instalado |
| `scripts/gerar-eventos.js` | Recalcula os eventos e os calendários (usa a biblioteca astronomy-engine) |
| `scripts/enviar-alertas.js` | Roda no GitHub todo dia e manda o push para quem escolheu cada tipo |
| `.github/workflows/lunario-alertas.yml` | O agendamento diário (fica na raiz do repositório) |

## Tipos de evento (e as "tags" de cada inscrito no OneSignal)

`lua` fases · `superlua` superluas, microluas, Lua Azul · `eclipse` eclipses (com visibilidade nas capitais) ·
`meteoros` 10 chuvas por ano · `alinhamento` desfiles de 4–5 planetas · `conjuncao` planeta com planeta e Lua com planeta ·
`planetas` oposições e maior afastamento de Mercúrio/Vênus · `estacoes` equinócios e solstícios.

Quando a pessoa ativa os alertas ou muda as chavinhas, o app grava `lua=1`, `meteoros=0` etc. no OneSignal.
O robô do GitHub manda cada aviso só para quem tem a tag daquele tipo igual a 1.

## 1. Publicar o site (GitHub Pages)

1. No repositório `casacagames.github.io`, envie a pasta `lunario/` inteira.
2. Envie também a pasta `.github/workflows/` (com o arquivo `lunario-alertas.yml`) para a **raiz** do repositório.
3. Em 1 ou 2 minutos o site fica em `https://casacagames.github.io/lunario/`.

A agenda e a opção II (calendário) já funcionam aqui, sem mais nada.

## 2. Ligar as notificações push (opção I) — OneSignal, grátis

1. Crie uma conta em onesignal.com → **New App** → nome "Lunário" → plataforma **Web**.
2. Escolha **Typical Site**. Em *Site URL* ponha `https://casacagames.github.io`.
   Ative **Safari / iOS**, se o assistente pedir. Em *Service worker*, nas opções avançadas, use:
   - Path to service worker files: `/lunario/`
   - Main service worker filename: `sw.js`
   - Service worker registration scope: `/lunario/`
3. Ao final, copie o **App ID** e cole em `lunario/config.js`:
   `onesignalAppId: "cole-aqui-o-app-id"`
4. Em *Settings › Keys & IDs*, gere uma **REST API Key**.
5. No GitHub, no repositório: **Settings › Secrets and variables › Actions › New repository secret**:
   - `ONESIGNAL_APP_ID` = o App ID
   - `ONESIGNAL_REST_KEY` = a REST API Key
6. Teste: aba **Actions** › "Lunário — alerta de fase da Lua" › **Run workflow** › teste = `sim`.
   Quem estiver inscrito recebe "✨ Teste do Lunário".

Depois disso, todo dia às 7h (Brasília) o GitHub confere os eventos do dia.
Para cada evento do dia, manda o aviso só para quem escolheu aquele tipo. Eclipses avisam também na véspera.

## No Android

1. Abrir o site no **Chrome** → menu **⋮** → **Instalar app** (ou **Adicionar à tela inicial**) → **Instalar**.
2. Abrir o Lunário pelo ícone → **Ativar alertas** → Permitir.

No Android o aviso funciona até sem instalar, mas instalado fica melhor.

## No iPhone (iOS 16.4 ou mais novo)

1. Abrir o site no **Safari** → Compartilhar → **Adicionar à Tela de Início**.
2. Abrir o Lunário pelo ícone → **Ativar alertas** → Permitir.

Pelo Safari normal (sem instalar), o iPhone não deixa ativar a notificação.

## Ajustes comuns

- **Horário do push:** mude o `cron` no `.yml` (está em UTC: `0 10 * * *` = 7h de Brasília).
- **Recalcular eventos / mudar o horário do alerta do calendário** (`TRIGGER:PT8H` = 8h):
  em `lunario/scripts`, rode `npm install` e depois `node gerar-eventos.js`. Os dados já vão até 2036.
- **Depois de mudar arquivos do app**, aumente a versão em `sw.js` (`lunario-v1` → `lunario-v2`)
  para os celulares baixarem a versão nova.
