import { GameTheme } from '../models/theme.model';

/**
 * Tema League of Legends - Estilo épico com cores escuras e douradas
 */
export const LOL_THEME: GameTheme = {
  id: 'lol',
  name: 'League of Legends',
  description: 'Tema inspirado no universo de League of Legends com estética épica e sombria.',

  styles: {
    '--theme-bg': '#010a13',
    '--theme-primary': '#c89b3c',
    '--theme-secondary': '#0a323c',
    '--theme-accent': '#c8aa6e',
    '--theme-font': "'Beaufort for LOL', 'Cinzel', serif",
    '--card-bg': '#1e2328',
    '--theme-text': '#f0e6d2',
    '--theme-danger': '#ff4655',
    '--theme-success': '#1fad64',
    '--theme-pattern': 'url("/themes/lol/images/pattern.svg")',
  },

  assets: {
    logo: '/themes/lol/images/logo.png',
    backgroundImage: '/themes/lol/images/summoners-rift-bg.jpg',
    backgroundPattern: '/themes/lol/images/pattern.svg',
  },

  roles: {
    werewolf: {
      roleId: 'werewolf',
      displayName: 'Warwick',
      description: 'A Ira Desacorrentada de Zaun. Caçe os campeões durante a noite.',
      imageUrl: '/themes/lol/images/roles/warwick.png',
      iconUrl: '/themes/lol/images/roles/warwick-icon.png',
    },
    villager: {
      roleId: 'villager',
      displayName: 'Invocador',
      description: 'Um invocador comum. Vote para banir os traidores.',
      imageUrl: '/themes/lol/images/roles/summoner.png',
      iconUrl: '/themes/lol/images/roles/summoner-icon.png',
    },
    seer: {
      roleId: 'seer',
      displayName: 'Twisted Fate',
      description: 'O Mestre das Cartas. Revele o destino de um campeão cada noite.',
      imageUrl: '/themes/lol/images/roles/twisted-fate.png',
      iconUrl: '/themes/lol/images/roles/twisted-fate-icon.png',
    },
    doctor: {
      roleId: 'doctor',
      displayName: 'Soraka',
      description: 'A Filha das Estrelas. Cure um aliado cada noite.',
      imageUrl: '/themes/lol/images/roles/soraka.png',
      iconUrl: '/themes/lol/images/roles/soraka-icon.png',
    },
    hunter: {
      roleId: 'hunter',
      displayName: 'Graves',
      description: 'O Fora da Lei. Ao morrer, leve um inimigo junto.',
      imageUrl: '/themes/lol/images/roles/graves.png',
      iconUrl: '/themes/lol/images/roles/graves-icon.png',
    },
    witch: {
      roleId: 'witch',
      displayName: 'Morgana',
      description: 'A Decaída. Use suas magias para curar ou envenenar.',
      imageUrl: '/themes/lol/images/roles/morgana.png',
      iconUrl: '/themes/lol/images/roles/morgana-icon.png',
    },
  },

  sounds: {
    dayStart: '/themes/lol/sounds/day-start.mp3',
    nightStart: '/themes/lol/sounds/night-start.mp3',
    vote: '/themes/lol/sounds/vote.mp3',
    death: '/themes/lol/sounds/death.mp3',
    victory: '/themes/lol/sounds/victory.mp3',
  },
};

