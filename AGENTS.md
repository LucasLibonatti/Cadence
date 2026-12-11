# AGENTS.md — Cadence

## Visão do Produto
**Cadence** é uma aplicação web (PWA) de treino de força guiado por áudio em onda (tempo sob tensão) e registro determinístico de cargas. O foco é uso discreto na academia com fone de ouvido, sem depender de olhar a tela durante a série e sem qualquer uso de IA dentro do app.

## Stack Obrigatória
- **Core:** React 18+, TypeScript (strict mode), Vite
- **Estilo:** Tailwind CSS v4
- **Ícones:** Lucide React (traço fino, `strokeWidth={1.75}`)
- **Áudio:** Web Audio API nativa (zero bibliotecas pesadas, zero MP3)
- **Persistência:** `localStorage` (com abstração pronta para migração futura)
- **Offline:** Vite PWA Plugin (manifest + service worker)

## Design System (Tokens Oficiais)
A estética é inspirada em telemetria esportiva de precisão (Whoop / Linear / Teenage Engineering).

### Paleta (Preto Claro + Verde-Água)
- **Background Principal (Preto Claro / Carvão):** `#0E1111` (nunca usar `#000000` puro nem cinza lavado)
- **Superfície / Cards:** `#151A1A`
- **Superfície Elevada / Hover:** `#1C2323`
- **Bordas Sutis:** `1px solid #242E2E`
- **Cor Primária (Verde-Água):** `#2DD4BF`
- **Verde-Água Ativo / Destaque:** `#00E5C4`
- **Verde-Água Suave (Fundo de badges):** `rgba(45, 212, 191, 0.12)`
- **Texto Principal:** `#F1F5F5`
- **Texto Secundário:** `#8B9B9B`
- **Alerta / Falha / Parada Imediata:** `#F43F5E`

### Tipografia
- **UI:** `Inter` ou `Plus Jakarta Sans`
- **Números, Timers, Cargas e Cadências:** `JetBrains Mono` com `font-variant-numeric: tabular-nums` obrigatório (números não podem tremer na tela).

## Regras Anti-"Cara de IA" (Obrigatório)
- **PROIBIDO:** gradientes roxos/azuis, sombras neon exageradas (`box-shadow` brilhante), cards com bordas arco-íris, emojis na interface, textos motivacionais genéricos ou landing page de marketing.
- **OBRIGATÓRIO:** layout *mobile-first* pensado para uso com uma mão só, alvos de toque mínimos de `48px x 48px`, alto contraste, espaçamento limpo e hierarquia tipográfica clara.

## Fronteiras de Arquivos e Regras de Engenharia
1. **Contratos Travados:** Após a Fase 1, **não altere** `src/types/` nem `src/styles/tokens.css` sem autorização explícita.
2. **Isolamento do Áudio:** Toda lógica da Web Audio API deve viver exclusivamente em `src/engine/audio/`. Nunca instancie `AudioContext` diretamente dentro de componentes React.
3. **Validação Obrigatória:** Antes de concluir qualquer tarefa, rode `npx tsc --noEmit` e `npm run build` garantindo zero erros.