# Mentos & Cola Cats 🐱🥤

Jeu 3D en temps réel (Three.js) : un chaton noir perché sur le buffet lance des Mentos dans la bouche grande ouverte de son complice roux avachi sur le canapé, puis verse une bouteille de 1.5L de Coca… et le geyser transperce le toit de l'appartement.

## Fonctionnalités

- Chats en vraie fourrure 3D (shell texturing), grands yeux brillants, coussinets roses
- Vue par-dessus l'épaule du chat lanceur, intro cinématique
- 6 niveaux : distance qui augmente, chat qui glisse, qui ferme la bouche, qui saute de coussin en coussin…
- Geyser de Coca qui explose le plafond et les tuiles du toit
- Sons procéduraux (Web Audio API)
- Jouable sur mobile : glisser pour viser, relâcher pour lancer

## Stack

TanStack Start · React 19 · TypeScript · Tailwind CSS v4 · Three.js · Nitro (déploiement Vercel)

## Lancer en local

```bash
pnpm install
pnpm dev   # http://localhost:3000
```

## Déploiement

Importer le repo sur [Vercel](https://vercel.com/new) : Nitro détecte automatiquement l'environnement Vercel, aucune configuration nécessaire.
