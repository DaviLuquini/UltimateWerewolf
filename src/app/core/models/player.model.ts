/**
 * Status atual do jogador na partida
 */
export type PlayerStatus = 'ALIVE' | 'DEAD' | 'SPECTATING';

/**
 * Identificadores dos papéis disponíveis no jogo
 */
export type RoleId = 'werewolf' | 'villager' | 'seer' | 'doctor' | 'hunter' | 'witch';

/**
 * Representa um jogador na partida
 */
export interface Player {
  id: string;
  name: string;
  avatarUrl?: string;
  roleId?: RoleId;
  roleImage?: string;
  status: PlayerStatus;
  isHost?: boolean;
  votedFor?: string; // ID do jogador votado
  isProtected?: boolean; // Protegido pelo médico
  lastAction?: string; // Última ação realizada
  targetedBy?: string[]; // IDs dos jogadores que atacaram/escolheram este jogador
  witchHealUsed?: boolean; // Bruxa já usou poção de cura
  witchPoisonUsed?: boolean; // Bruxa já usou poção de veneno
  investigatedRole?: RoleId; // Role investigada pelo vidente (apenas para UI)
  hasActedThisPhase?: boolean; // Jogador completou sua ação na fase atual
  hasSeenRole?: boolean; // Jogador já viu sua função
}

/**
 * Configuração inicial de um jogador ao entrar na sala
 */
export interface PlayerConfig {
  name: string;
  avatarUrl?: string;
}

/**
 * Resultado de uma votação
 */
export interface VoteResult {
  playerId: string;
  playerName: string;
  voteCount: number;
  voters: string[];
}

