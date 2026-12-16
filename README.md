# Cadence — Treino de Força Guiado por Áudio em Onda

[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square)](https://react.dev/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-Offline--First-2DD4BF?style=flat-square)](https://vite-pwa-org.netlify.app/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)](https://www.typescriptlang.org/)

O **Cadence** é um PWA *offline-first* e *mobile-first* para treino de força que substitui cronômetros visuais por um **guia sonoro contínuo em onda** gerado em tempo real no navegador (Web Audio API), combinado com registro rápido de cargas e relatórios determinísticos em Markdown. Projetado para uso com uma mão na academia — inclusive em modo avião — sem backend, sem cadastro e sem dependência de arquivos de áudio externos.

---

## Funcionalidades Principais

- **Síntese sonora de cadência em tempo real:** gera uma onda contínua (Dó → Sol → Dó em `261,63–392 Hz` ou `130,81–196 Hz`) nas formas senoidal ou triangular, com controle de volume, contagem pré-série (`0–10s`) e bipes de fim de descanso — permitindo manter o tempo exato de cada fase da repetição sem olhar para a tela.
- **Hub de treinos configurável:** monte e edite sua rotina semanal com reordenação de exercícios, séries, repetições-alvo, carga padrão, tempo de descanso e cadência de 4 fases (excêntrica, alongamento, concêntrica e contração).
- **Catálogo de exercícios com preview visual:** acervo inicial com exercícios e treinos-base, busca e filtros por grupo muscular, criação de exercícios customizados e preview de postura com ajuste fino (`-5s` / `+5s`).
- **Registro rápido no descanso:** ajuste carga com stepper inteligente (`2,5 kg` abaixo de `25 kg`, `5 kg` acima ou modo preciso de `1 kg`), repetições, nível de esforço (*Leve*, *No alvo*, *Falha*) e observação curta em poucos toques.
- **Relatórios determinísticos em Markdown:** consolide cada sessão ou a semana inteira (volume total em kg e ordem cronológica) com cópia em um toque para Notion, Obsidian ou planilhas.
- **PWA instalável + Screen Wake Lock:** funciona 100% offline em tela cheia (*standalone*) e mantém a tela acesa automaticamente durante a execução das séries.

---

## Arquitetura & Decisões Técnicas

```mermaid
flowchart LR
    U["Navegador Mobile / PWA (React 19 + Vite 8)"] -->|"Cadência 4-fases"| AUDIO["CadenceAudioEngine (Web Audio API)"]
    U -->|"Mantém tela ativa"| WL["Screen Wake Lock API"]
    U <-->|"Treinos, Cargas e Histórico"| STORE["localStore (localStorage)"]
    U -->|"Exportação 1-clique"| RPT["Gerador de Relatório Markdown"]
    SW["Service Worker (Workbox)"] -.->|"Precache offline"| U
```

### Stack Principal

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (`strict`), Vite 8, Tailwind CSS v4, Lucide React |
| **Motor de Áudio** | Web Audio API nativa (`AudioContext`, `OscillatorNode`, `GainNode`) isolada em `src/engine/audio/` + Screen Wake Lock API |
| **Offline & PWA** | `vite-plugin-pwa` (Workbox `autoUpdate`, manifest `standalone`, precache de assets e cache de fontes) |
| **Persistência** | `localStorage` encapsulado em `src/storage/localStore.ts` (arquitetura *local-first* sem backend) |
| **Testes** | Vitest 5 (16 testes unitários cobrindo motor de áudio e geração determinística de relatórios) |

### Decisões de Arquitetura (Trade-offs)

- **Síntese via Web Audio API vs. arquivos MP3:** sintetizar a onda matematicamente em tempo real elimina latência, zera o peso de mídia no cache offline e permite ajustar dinamicamente duração de cada fase, oitava e forma de onda sem precisar gravar dezenas de faixas.
- **Isolamento do motor de áudio (`src/engine/audio/`):** nenhum componente React instancia `AudioContext` diretamente, facilitando testes unitários determinísticos e controle seguro de recursos de áudio no ciclo de vida da sessão.
- **Arquitetura 100% *local-first* (`localStorage`) vs. backend com login:** garante abertura instantânea, funcionamento completo em modo avião dentro da academia e privacidade absoluta, com o trade-off de manter os dados apenas no dispositivo atual (mitigado pela exportação de relatórios em Markdown).

---

## Segurança, Privacidade & Qualidade

- **Zero segredos e zero coleta de dados:** aplicação 100% *client-side*, sem backend, sem cookies de rastreamento e sem chaves privadas.
- **Headers endurecidos (`vercel.json`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva, `Cross-Origin-Opener-Policy: same-origin` e `Cross-Origin-Resource-Policy: same-origin`.
- **Testes automatizados (Vitest — 16 testes unitários):**
  - `src/engine/audio/audio.test.ts` (6 testes) — parâmetros e comportamento do motor de áudio em onda.
  - `src/utils/reportGenerator.test.ts` (10 testes) — formatação determinística de relatórios de sessão e consolidado semanal em Markdown.

---

## Como Executar Localmente

### Pré-requisitos

- **Node.js 20+** e **npm**

### Passo a passo

1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/LucasLibonatti/Cadence.git
   cd Cadence
   npm install
   ```

2. **(Opcional) Configure variáveis públicas:**
   Nenhuma chave secreta é necessária. Se quiser personalizar nome/versão, copie o modelo:
   ```bash
   cp .env.example .env.local
   ```

3. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:5173`.

### Scripts Disponíveis

| Script | Comando | Descrição |
| :--- | :--- | :--- |
| `dev` | `npm run dev` | Inicia o servidor Vite com HMR. |
| `typecheck` | `npm run typecheck` | Executa checagem estrita de tipos TypeScript (`tsc --noEmit`). |
| `test` | `npm test` | Roda os 16 testes unitários com Vitest (`vitest run`). |
| `build` | `npm run build` | Executa typecheck e gera o bundle PWA de produção em `dist/`. |
| `preview` | `npm run preview` | Serve localmente o build de produção. |

---

## Estrutura do Projeto

```text
Cadence/
├── public/                # Ícone vetorial PWA (cadence-icon.svg)
├── src/
│   ├── components/        # Catálogo (cards, modais), layout e sessão (RestPanel, WaveVisualizer)
│   ├── data/              # Exercícios e treinos-base (seedExercises.ts)
│   ├── engine/audio/      # Motor Web Audio API, Wake Lock e testes unitários
│   ├── pages/             # Hub, Catálogo, Histórico, Ajustes e Sessão Ativa
│   ├── storage/           # Persistência local-first (localStore.ts)
│   ├── styles/            # Tokens do design system (tokens.css)
│   ├── types/             # Contratos TypeScript de domínio
│   └── utils/             # Utilitários, grupos musculares e gerador de relatórios Markdown + testes
├── .env.example           # Variáveis públicas opcionais
├── vercel.json            # Rewrite SPA, cache de assets/SW e headers de segurança
└── vite.config.ts         # Configuração Vite + VitePWA (Workbox)
```

---

## Licença

Distribuído sob a licença **MIT**.

---

## Autor

**Lucas Alexander Libonatti**

- GitHub: [github.com/LucasLibonatti](https://github.com/LucasLibonatti)
- LinkedIn: [linkedin.com/in/lucaslibonatti](https://linkedin.com/in/lucaslibonatti)
