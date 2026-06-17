# Sales AI — Design System

## Princípios
- Dark mode é o padrão (classe `dark` no `<html>`)
- Cores via CSS variables — nunca hardcoded
- Fonte: DM Sans (sans) + IBM Plex Mono (mono)
- Bordas: sempre `border border-border`
- Sem gradientes, sem shadows decorativas
- Border radius: sm=6px, md=8px, lg=12px, xl=16px

## Cores disponíveis (seguir o tema — não adicionar novas)
- Primary (verde): `text-primary`, `bg-primary`, `border-primary`
- Muted: `text-muted-foreground`, `bg-muted`
- Card: `bg-card`, `text-card-foreground`
- Destructive (vermelho): `text-destructive`, `bg-destructive`
- Secondary (azul claro): `bg-secondary`, `text-secondary-foreground`

## Scores — usar sempre os tokens semânticos
- Elite (86-100): `text-score-elite`, `bg-score-elite-subtle`
- Bom (66-85): `text-score-good`, `bg-score-good-subtle`
- Em desenvolvimento (41-65): `text-score-developing`, `bg-score-developing-subtle`
- Crítico (0-40): `text-score-critical`, `bg-score-critical-subtle`

## Componentes padrão
- Card: `bg-card border border-border rounded-lg`
- Badge/pill: `text-xs font-medium px-2 py-0.5 rounded-full`
- Label de seção: `text-xs font-medium uppercase tracking-widest text-muted-foreground`
- Botão primário: `bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium`
- Botão outline: `border border-border rounded-md px-4 py-2 text-sm text-muted-foreground hover:bg-muted`

## Tipografia
- Heading principal: `text-base font-medium text-foreground`
- Subtítulo: `text-sm text-muted-foreground`
- Label uppercase: `text-xs font-medium uppercase tracking-widest text-muted-foreground`
- Score grande: `text-2xl font-medium` com cor semântica
- Metadados: `text-xs text-muted-foreground`

## NÃO usar
- Cores fora do tema (amber, coral, pink, teal, orange)
- font-weight 600, 700, 800
- box-shadow decorativa
- background com gradiente
- cores hardcoded (#hex direto no JSX)
