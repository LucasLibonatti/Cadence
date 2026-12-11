---

### 3. `PLAN.md`

```markdown
# PLAN.md — Orquestração de Fases

## Fase 1 — Fundação, Design System e Contratos [SOLO]
- **Responsável:** Antigravity (modelo forte de front/arquitetura)
- **Escopo:**
  - [x] Inicializar projeto Vite + React + TypeScript + Tailwind v4
  - [x] Configurar `src/styles/tokens.css` com paleta oficial e fontes (`Inter` + `JetBrains Mono`)
  - [x] Criar todos os tipos em `src/types/index.ts` conforme `SPEC.md`
  - [x] Criar camada de storage em `src/storage/localStore.ts`
  - [x] Popular catálogo inicial (`src/data/seedExercises.ts`) e treinos base (`Superior A`, `Inferior A`, `Superior B`, `Inferior B`)
  - [x] Criar shell de navegação *mobile-first* (barra inferior: Treinos, Catálogo, Histórico, Ajustes)
- **Checkpoint:** App navegável, visual limpo sem cara de IA, `tsc --noEmit` e `npm run build` passando.

## Fase 2A — Hub de Treinos, Catálogo e Busca [PARALELO]
- **Responsável:** FCC (`gemini/gemini-2.5-pro`)
- **Pastas permitidas:** `src/pages/Hub/`, `src/pages/Catalog/`, `src/components/catalog/`
- **Escopo:**
  - [ ] Barra de pesquisa instantânea por nome, grupo muscular e equipamento
  - [ ] Criador/editor de treinos com configuração completa (séries, reps, carga, cadência, ciclos de áudio, descanso)
  - [ ] Modal discreto de preview de execução (YouTube mudo recortado)
- **Checkpoint:** Criar, editar e buscar exercícios/treinos com persistência no `localStorage`.

## Fase 2B — Motor Sonoro em Onda + Wake Lock [PARALELO]
- **Responsável:** Codex (Medium/High)
- **Pastas permitidas:** `src/engine/audio/`
- **Escopo:**
  - [ ] Implementar `CadenceAudioEngine` usando Web Audio API (`AudioContext.currentTime`)
  - [ ] Suporte a delay inicial, rampas exponenciais Dó→Sol→Dó, pausas isométricas, stop imediato e bipes de fim de descanso
  - [ ] Implementar helper de `Screen Wake Lock API` com fallback seguro
  - [ ] Criar página/painel de teste isolado ou testes unitários para validação
- **Checkpoint:** Áudio suave sem estalos, parada instantânea e contagem exata no celular.

## Fase 3A — Execução Ativa e Registro no Descanso [PARALELO]
- **Responsável:** Antigravity
- **Pastas permitidas:** `src/pages/WorkoutSession/`, `src/components/session/`
- **Escopo:**
  - [x] Integrar `CadenceAudioEngine` à tela de execução ativa
  - [x] Visualizador minimalista da onda sincronizado com a fase atual
  - [x] Timer de descanso automático + painel rápido de 3 toques (Carga, Reps, Esforço)
  - [x] Salvar `SessionLog` completo ao encerrar o treino
- **Checkpoint:** Simular treino completo, interromper uma série no meio e salvar log sem bugs.

## Fase 3B — Gerador de Relatório Determinístico [PARALELO]
- **Responsável:** Codex (Medium) ou FCC Default
- **Pastas permitidas:** `src/utils/reportGenerator.ts`, `src/utils/reportGenerator.test.ts`
- **Escopo:**
  - [ ] Função pura para formatar relatório por sessão e relatório semanal consolidado
  - [ ] Testes unitários cobrindo séries completas, falhas e paradas antecipadas
- **Checkpoint:** Output idêntico ao padrão do `SPEC.md` com testes passando.

## Fase 4 — Integração Final, Ajustes de Áudio e PWA [SOLO]
- **Responsável:** Antigravity
- **Escopo:**
  - [x] Tela de Histórico com botão "Copiar Relatório" (1 clique + feedback visual)
  - [x] Tela de Ajustes de Áudio (oitava Dó3/Dó4, onda senoidal/triangular, delay inicial, volume)
  - [x] Configurar `vite-plugin-pwa` (ícone minimalista da onda, `theme_color: #0E1111`, modo standalone offline)
  - [x] Revisão final de responsividade mobile e build de produção
- **Checkpoint:** App instalável no celular, funcionando em modo avião. ✅ Concluído