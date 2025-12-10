/**
 * Representa os assets visuais de um papel (role) no jogo
 */
export interface RoleAsset {
  roleId: 'werewolf' | 'villager' | 'seer' | 'doctor' | 'hunter' | 'witch';
  displayName: string;
  description: string;
  imageUrl: string;
  iconUrl?: string;
}

/**
 * Define as variáveis CSS que compõem o estilo visual de um tema
 */
export interface ThemeStyles {
  '--theme-bg': string;
  '--theme-primary': string;
  '--theme-secondary': string;
  '--theme-accent': string;
  '--theme-font': string;
  '--card-bg': string;
  '--theme-text': string;
  '--theme-danger': string;
  '--theme-success': string;
  '--theme-pattern'?: string;
}

/**
 * Assets visuais gerais do tema (logos, backgrounds, etc.)
 */
export interface ThemeAssets {
  logo: string;
  backgroundImage?: string;
  backgroundPattern?: string;
  favicon?: string;
}

/**
 * Configuração completa de um tema do jogo
 */
export interface GameTheme {
  id: string;
  name: string;
  description: string;
  styles: ThemeStyles;
  assets: ThemeAssets;
  roles: Record<string, RoleAsset>;
  sounds?: {
    dayStart?: string;
    nightStart?: string;
    vote?: string;
    death?: string;
    victory?: string;
  };
}

