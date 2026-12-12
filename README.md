# Cadence

**Treino de força guiado por áudio em onda e registro determinístico de cargas.**  
PWA offline-first, mobile-first, sem dependências de backend ou IA.

---

## Problema

Na academia, três atritos constantes atrapalham a progressão consistente:

1. **Olhar a tela** — cronômetros visuais forçam desviar o foco da execução e da postura.
2. **Perda de cadência** — sem guia sonoro contínuo, a velocidade das repetições varia (excêntrica apressada, pausa no alongamento pulada, contração incompleta).
3. **Registro impreciso** — anotações manuais em papel ou apps genéricos geram dados ruidosos, dificultando análise de volume e progressão de carga.

## Proposta de Valor

**Guia sonoro contínuo em onda** via Web Audio API (síntese em tempo real, zero latência, zero arquivos de mídia) + **telemetria determinística offline** (localStorage, pronto para migração futura). O app roda 100% no navegador, instalável como PWA, funcional em modo avião.

---

## Funcionalidades Principais

| Área | Detalhes |
|------|----------|
| **Síntese sonora em tempo real** | Onda Dó→Sol→Dó (261.63→392 Hz ou 130.81→196 Hz), formas senoidal/triangular, volume ajustável, delay pré-série (0–10s), bipes de fim de descanso. |
| **Hub de treinos configurável** | Criação/edição de treinos semanais, reordenação por drag-handle, exercícios com séries, rep-alvo, carga padrão, descanso, cadência 4-fases (excêntrica, alongamento, concêntrica, contração) e ciclos de áudio. |
| **Preview visual recortado** | YouTube embed limpo (`autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&loop=1&playlist=ID&start=S&end=E`), container `overflow-hidden` + `scale-[1.35]` oculta título/legenda/overlays. Ajuste fino `-5s/+5s` no modal para recalibrar ponto de início. |
| **Registro rápido (3 toques no descanso)** | Painel de descanso com stepper inteligente de carga (2.5kg < 25kg, 5kg ≥ 25kg, toggle para 1kg), stepper de repetições, seletor de esforço 3-botões (Leve/No alvo/Falha), nota curta opcional. |
| **Relatório determinístico em Markdown** | Sessão individual e semanal consolidado (volume total kg, ordem cronológica, separadores), copiável com um toque para planilhas/Notion/Obsidian. |
| **PWA offline-first** | Service Worker `autoUpdate`, manifest `standalone` portrait, ícones SVG maskable, cache de fontes Google, `workbox` precache de assets. |
| **Screen Wake Lock** | Mantém tela acesa durante a série (recupera automaticamente ao voltar de background). |

---

## Stack Técnica & Decisões de Arquitetura

| Camada | Escolha | Rationale |
|--------|---------|-----------|
| **Core** | React 18 + TypeScript (strict) + Vite | Ecossistema maduro, HMR rápido, tree-shaking nativo. |
| **Estilo** | Tailwind CSS v4 (CSS-first, `@theme`) | Tokens de design como variáveis CSS nativas, zero runtime, bundle mínimo. |
| **Ícones** | Lucide React (`strokeWidth={1.75}`) | Traço fino consistente com estética telemetria (Whoop/Linear/Teenage Engineering). |
| **Áudio** | Web Audio API nativa (`AudioContext`, `OscillatorNode`, `GainNode`) | Síntese em tempo real, latência ~0ms, zero dependências pesadas, zero MP3. Motor isolado em `src/engine/audio/`. |
| **Persistência** | `localStorage` com abstração `CadenceStore` | Local-first, migração futura para IndexedDB/Supabase/Firebase sem quebrar UI. Validação JSON + fallback seguro. |
| **Offline** | `vite-plugin-pwa` (Workbox `generateSW`) | `registerType: 'autoUpdate'`, precache + runtime caching de fontes, `clientsClaim` + `skipWaiting`. |
| **Tipografia** | Inter (UI) + JetBrains Mono (`font-variant-numeric: tabular-nums`) | Números não tremem em timers/cargas/cadências. |
| **Testes** | Vitest (unit: audio engine, report generator) | Fast, ESM-native, compatível com Vite. |

### Fronteiras de Arquitetura (Travadas)

- `src/types/index.ts` — Contratos de domínio (Exercise, Workout, SessionLog, CadenceConfig, AudioSettings). **Não alterar sem autorização.**
- `src/styles/tokens.css` — Paleta, tipografia, raios, touch targets. **Não alterar sem autorização.**
- `src/engine/audio/` — Isolamento total da Web Audio API. Nenhum componente React instancia `AudioContext` diretamente.
- Validação obrigatória antes de commit: `npx tsc --noEmit && npm run build && npx vitest run`.

---

## Design System (Tokens)

```css
/* Preto Claro + Verde-Água */
--bg-primary: #0E1111;        /* background principal (nunca #000) */
--bg-surface: #151A1A;        /* cards/superfícies */
--bg-elevated: #1C2323;       /* hover/elevação */
--border-subtle: #242E2E;     /* bordas 1px */

--accent-primary: #2DD4BF;    /* verde-água principal */
--accent-active: #00E5C4;     /* estado ativo/hover */
--accent-soft: rgba(45,212,191,0.12); /* badges/fundos sutis */

--text-primary: #F1F5F5;
--text-secondary: #8B9B9B;

--alert-danger: #F43F5E;      /* parada imediata/erro */

--font-sans: 'Inter', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', ui-monospace, monospace;
--touch-target-min: 48px;     /* alvo mínimo de toque */
```

**Regras anti-"cara de IA":** Sem gradientes roxos/azuis, sombras neon, bordas arco-íris, emojis na UI, textos motivacionais genéricos. Layout mobile-first (360–430px), uma mão só, alto contraste, hierarquia tipográfica clara.

---

## Instalação & Execução Local

```bash
# Pré-requisitos: Node.js 20+
git clone <repo-url>
cd Cadence

# Instalar dependências
npm install

# Desenvolvimento (HMR)
npm run dev

# Build de produção
npm run build

# Preview do build
npm run preview

# Type-check (strict)
npx tsc --noEmit

# Testes unitários
npx vitest run
```

### Variáveis de Ambiente

Nenhuma chave secreta necessária. O app é 100% client-side.

```bash
# Opcional: variáveis públicas não-sensíveis
cp .env.example .env.local
```

Conteúdo de `.env.example`:
```env
VITE_APP_NAME=Cadence
VITE_APP_VERSION=1.0.0
```

---

## Deploy na Vercel

1. **Push para GitHub** (branch `main`).
2. **Import Project** no Vercel → selecione o repo.
3. **Framework Preset:** Vite (detectado automaticamente).
4. **Build Command:** `npm run build` (já no `vercel.json`).
5. **Output Directory:** `dist` (já no `vercel.json`).
6. **Environment Variables:** Nenhuma obrigatória. Opcional: `VITE_APP_NAME`, `VITE_APP_VERSION`.

O `vercel.json` incluído configura:
- **SPA Rewrite:** `/(.*)` → `/index.html` (histórico do navegador funciona).
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva, `COOP/ CORP` same-origin.
- **Cache:** Assets imutáveis (1 ano), SW sem cache.

---

## Estrutura de Pastas (Resumo)

```
src/
├── components/
│   ├── catalog/        # ExerciseCard, YouTubePreviewModal, CustomExerciseModal
│   ├── layout/         # AppShell, BottomNav
│   └── session/        # RestPanel, WaveVisualizer
├── engine/
│   └── audio/          # CadenceAudioEngine, wakeLock, tests
├── pages/
│   ├── Catalog/        # Catálogo + busca + filtros
│   ├── History/        # Histórico + relatórios Markdown
│   ├── Hub/            # Treinos da semana + editor inline
│   ├── Settings/       # Calibração de áudio (oitava, waveform, volume, delay, teste)
│   └── WorkoutSession/ # Sessão ativa (motor de onda + registro)
├── storage/
│   └── localStore.ts   # Abstração CadenceStore + localStorage seguro
├── data/
│   └── seedExercises.ts# 42 exercícios seed + 4 treinos base
├── types/index.ts      # Contratos de domínio (TRAVADO)
├── styles/tokens.css   # Design tokens (TRAVADO)
└── utils/              # cn, muscleGroups, reportGenerator
```

---

## Validação Manual Necessária (Pós-Deploy)

| Item | Como Testar |
|------|-------------|
| **Áudio em background (iOS/Android)** | Iniciar série → travar tela / alternar app → verificar se onda continua e Wake Lock mantém tela acesa. |
| **Timestamps reais dos vídeos YouTube** | Abrir cada preview no catálogo → confirmar que o recorte inicia na execução do movimento (não na intro do instrutor). Ajustar `previewStartSec` no seed se necessário. |
| **PWA Install** | Acessar via HTTPS → "Adicionar à tela inicial" → abrir como app standalone → funcionar offline (modo avião). |
| **Stepper inteligente de carga** | No descanso: testar `-`/`+` abaixo de 25kg (passo 2.5) e acima (passo 5). Toggle para passo 1kg. |
| **Input direto de carga** | Tocar no valor numérico → teclado numérico → digitar `20` substituindo `120` → blur salva arredondado ao passo ativo. |
| **Ajuste de preview (-5s/+5s)** | No modal de postura → botões laterais recuam/avançam 5s → iframe recarrega com novo `start`. |
| **Relatório Markdown** | Histórico → "Copiar Relatório" → colar no Notion/Planilha → verificar formatação determinística. |

---

## Licença

MIT — Uso livre, modificação e distribuição permitidas.