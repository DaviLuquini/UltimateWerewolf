import { GameTheme } from '../models/theme.model';

/**
 * Tema Clash Royale - Estilo medieval/fantasia com cores vibrantes
 */
export const CLASH_THEME: GameTheme = {
  id: 'clash-royale',
  name: 'Clash Royale',
  description: 'O clássico tema medieval do Clash Royale com cores vibrantes e estilo fantasia.',

  styles: {
    '--theme-bg': '#1a1a2e',
    '--theme-primary': '#4fc3f7',
    '--theme-secondary': '#7c4dff',
    '--theme-accent': '#ffd700',
    '--theme-font': "'Supercell Magic', 'Fredoka One', sans-serif",
    '--card-bg': '#2d2d44',
    '--theme-text': '#ffffff',
    '--theme-danger': '#ff5252',
    '--theme-success': '#69f0ae',
    '--theme-pattern': 'url("assets/themes/clash-royale/images/pattern.svg")',
  },

  assets: {
    logo: 'assets/themes/clash-royale/images/logo.png',
    backgroundImage: 'assets/themes/clash-royale/images/arena-bg.jpg',
    backgroundPattern: 'assets/themes/clash-royale/images/pattern.svg',
  },

  roles: {
    werewolf: {
      roleId: 'werewolf',
      displayName: 'P.E.K.K.A',
      description: 'Durante a noite, elimine os aldeões. Vocês vencem quando restarem apenas P.E.K.K.As.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/pekka.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/pekka.png',
    },
    villager: {
      roleId: 'villager',
      displayName: 'Goblin',
      description: 'Descubra e elimine os P.E.K.K.As durante o dia através de votação.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/goblins.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/goblins.png',
    },
    seer: {
      roleId: 'seer',
      displayName: 'Mago',
      description: 'Cada noite, você pode revelar o papel de um jogador através de seus poderes mágicos.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/wizard.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/wizard.png',
    },
    doctor: {
      roleId: 'doctor',
      displayName: 'Curandeiro',
      description: 'Cada noite, proteja um jogador do ataque dos P.E.K.K.As com suas habilidades de cura.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/battle-healer.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/battle-healer.png',
    },
    hunter: {
      roleId: 'hunter',
      displayName: 'Esqueleto Gigante',
      description: 'Quando você morrer, pode levar outro jogador junto com sua bomba final.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/giant-skeleton.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/giant-skeleton.png',
    },
    witch: {
      roleId: 'witch',
      displayName: 'Bruxa',
      description: 'Possui uma poção de cura e uma de veneno, cada uma pode ser usada uma vez por jogo.',
      imageUrl: 'https://royaleapi.github.io/cr-api-assets/cards/witch.png',
      iconUrl: 'https://royaleapi.github.io/cr-api-assets/cards-75/witch.png',
    },
  },

  sounds: {
    dayStart: 'assets/themes/clash-royale/sounds/day-start.mp3',
    nightStart: 'assets/themes/clash-royale/sounds/night-start.mp3',
    vote: 'assets/themes/clash-royale/sounds/vote.mp3',
    death: 'assets/themes/clash-royale/sounds/death.mp3',
    victory: 'assets/themes/clash-royale/sounds/victory.mp3',
  },
};

