import { Injectable, computed, signal } from '@angular/core';
import { Player, PlayerStatus, RoleId, VoteResult } from '../models/player.model';

/**
 * Estados possíveis do jogo
 */
export type GameState = 'LOBBY' | 'ASSIGNING_ROLES' | 'ROLE_REVEAL' | 'DAY' | 'VOTING' | 'NIGHT' | 'GAME_OVER';

/**
 * Sub-fases da noite (ordem sequencial)
 */
export type NightPhase = 'WEREWOLF_TURN' | 'SEER_TURN' | 'DOCTOR_TURN' | 'WITCH_TURN' | 'VILLAGER_TURN' | 'COMPLETE';

/**
 * Resultado final do jogo
 */
export type GameResult = 'VILLAGERS_WIN' | 'WEREWOLVES_WIN' | null;

/**
 * Configuração da partida
 */
export interface GameConfig {
  minPlayers: number;
  maxPlayers: number;
  dayDuration: number; // segundos
  nightDuration: number; // segundos
  votingDuration: number; // segundos
}

const DEFAULT_CONFIG: GameConfig = {
  minPlayers: 4,
  maxPlayers: 16,
  dayDuration: 180,
  nightDuration: 60,
  votingDuration: 45,
};

/**
 * Serviço principal de gerenciamento do estado do jogo.
 * Utiliza Signals para reatividade (Angular 17+).
 */
@Injectable({ providedIn: 'root' })
export class GameEngineService {
  // ========== Estado Principal ==========

  /** Estado atual do jogo */
  public gameState = signal<GameState>('LOBBY');

  /** Sub-fase atual da noite (para turnos sequenciais) - mantido para compatibilidade/mensagens */
  public currentNightPhase = signal<NightPhase | null>(null);

  /** Ordem das fases noturnas para esta noite (embaralhada) - mantido para compatibilidade */
  private nightPhaseOrder = signal<NightPhase[]>([]);

  /** Índice atual na ordem das fases - mantido para compatibilidade */
  private currentPhaseIndex = signal<number>(0);

  /** ID do jogador cujo turno é agora na noite */
  public currentTurnPlayerId = signal<string | null>(null);

  /** Fila de turnos noturnos (ordem embaralhada de jogadores vivos) */
  private nightTurnQueue = signal<string[]>([]);

  /** Lista de jogadores na partida */
  public players = signal<Player[]>([]);

  /** Utilitário para embaralhar arrays (Fisher-Yates) */
  private shuffleArray<T>(items: T[]): T[] {
    const array = [...items];
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /** ID do jogador local */
  public localPlayerId = signal<string | null>(null);

  /** Configuração da partida */
  public config = signal<GameConfig>(DEFAULT_CONFIG);

  /** Resultado do jogo (quando terminar) */
  public gameResult = signal<GameResult>(null);

  /** Dia/Noite atual (contador) */
  public currentRound = signal<number>(0);

  /** Tempo restante na fase atual (segundos) */
  public timeRemaining = signal<number>(0);

  // ========== Computed Values ==========

  /** Jogadores vivos */
  public alivePlayers = computed(() => this.players().filter((p) => p.status === 'ALIVE'));

  /** Jogadores mortos */
  public deadPlayers = computed(() => this.players().filter((p) => p.status === 'DEAD'));

  /** Lobisomens vivos */
  public aliveWerewolves = computed(() =>
    this.alivePlayers().filter((p) => p.roleId === 'werewolf')
  );

  /** Aldeões vivos (não-lobisomens) */
  public aliveVillagers = computed(() =>
    this.alivePlayers().filter((p) => p.roleId !== 'werewolf')
  );

  /** Jogador local */
  public localPlayer = computed(() => this.players().find((p) => p.id === this.localPlayerId()));

  /** Verifica se o jogo pode iniciar */
  public canStartGame = computed(
    () =>
      this.players().length >= this.config().minPlayers &&
      this.players().length <= this.config().maxPlayers &&
      this.gameState() === 'LOBBY'
  );

  /** Verifica se é noite */
  public isNight = computed(() => this.gameState() === 'NIGHT');

  /** Verifica se é dia */
  public isDay = computed(() => this.gameState() === 'DAY' || this.gameState() === 'VOTING');

  /** Jogador local atual */
  public currentPlayer = computed(() => {
    const localId = this.localPlayerId();
    return this.players().find(p => p.id === localId) || null;
  });

  // ========== Métodos de Jogadores ==========

  /**
   * Adiciona um jogador à partida
   */
  addPlayer(player: Player): void {
    const currentPlayers = this.players();
    if (currentPlayers.length < this.config().maxPlayers) {
      this.players.set([...currentPlayers, player]);
    }
  }

  /**
   * Remove um jogador da partida
   */
  removePlayer(playerId: string): void {
    this.players.update((players) => players.filter((p) => p.id !== playerId));
  }

  /**
   * Atualiza um jogador específico
   */
  updatePlayer(playerId: string, updates: Partial<Player>): void {
    this.players.update((players) =>
      players.map((p) => (p.id === playerId ? { ...p, ...updates } : p))
    );
  }

  /**
   * Define o jogador local
   */
  setLocalPlayer(playerId: string): void {
    this.localPlayerId.set(playerId);
  }

  // ========== Métodos de Jogo ==========

  /**
   * Inicia o jogo
   */
  startGame(): void {
    if (!this.canStartGame()) {
      console.warn('[GameEngine] Não é possível iniciar o jogo.');
      return;
    }

    this.gameState.set('ASSIGNING_ROLES');
    this.assignRoles();
    this.currentRound.set(1);

    // Transição para a fase de revelação de papéis
    setTimeout(() => {
      this.gameState.set('ROLE_REVEAL');
    }, 1500);
  }

  /**
   * Revela a função para um jogador específico
   */
  revealRoleToPlayer(playerId: string): void {
    this.updatePlayer(playerId, { hasSeenRole: true });
  }

  /**
   * Verifica se todos os jogadores viram suas funções
   */
  allPlayersHaveSeenRoles(): boolean {
    return this.players().every(p => p.hasSeenRole === true);
  }

  /**
   * Calcula a distribuição de roles baseada no número de jogadores
   * Retorna um array com os roleIds que devem ser atribuídos
   */
  calculateRoleDistribution(playerCount: number): RoleId[] {
    const werewolfCount = Math.max(1, Math.floor(playerCount / 4));

    // Criar array de papéis
    const roles: RoleId[] = [];

    // Adicionar P.E.K.K.As (werewolf)
    for (let i = 0; i < werewolfCount; i++) {
      roles.push('werewolf');
    }

    // Adicionar papéis especiais (1 de cada se houver jogadores suficientes)
    if (playerCount > 4) roles.push('seer');
    if (playerCount > 5) roles.push('doctor');
    if (playerCount > 7) roles.push('hunter');
    if (playerCount > 9) roles.push('witch');

    // Preencher o resto com Goblins (villagers)
    while (roles.length < playerCount) {
      roles.push('villager');
    }

    return roles;
  }

  /**
   * Distribui papéis aleatoriamente entre os jogadores
   */
  private assignRoles(): void {
    const playerCount = this.players().length;
    const roles = this.calculateRoleDistribution(playerCount);

    // Embaralhar
    const shuffledRoles = roles.sort(() => Math.random() - 0.5);

    // Atribuir aos jogadores
    this.players.update((players) =>
      players.map((player, index) => ({
        ...player,
        roleId: shuffledRoles[index],
      }))
    );
  }

  /**
   * Inicia a fase da noite
   */
  startNight(): void {
    this.gameState.set('NIGHT');
    this.timeRemaining.set(this.config().nightDuration);

    // Limpar ações da fase anterior e embaralhar ordem dos jogadores
    const currentPlayers = this.players();
    const shuffledPlayers = this.shuffleArray(currentPlayers);
    this.players.set(shuffledPlayers.map(p => ({ ...p, hasActedThisPhase: false })));

    // Criar fila de turnos baseada em jogadores vivos (não roles)
    const alive = this.alivePlayers();
    const turnQueue = this.shuffleArray(alive.map(p => p.id));
    this.nightTurnQueue.set(turnQueue);
    this.currentTurnPlayerId.set(null);

    // Manter compatibilidade com sistema antigo para mensagens
    const availablePhases: NightPhase[] = [];
    if (alive.some(p => p.roleId === 'werewolf')) {
      availablePhases.push('WEREWOLF_TURN');
    }
    if (alive.some(p => p.roleId === 'seer')) {
      availablePhases.push('SEER_TURN');
    }
    if (alive.some(p => p.roleId === 'doctor')) {
      availablePhases.push('DOCTOR_TURN');
    }
    if (alive.some(p => p.roleId === 'witch')) {
      availablePhases.push('WITCH_TURN');
    }
    if (alive.some(p => p.roleId === 'villager')) {
      availablePhases.push('VILLAGER_TURN');
    }
    const shuffledPhases = this.shuffleArray(availablePhases);
    this.nightPhaseOrder.set(shuffledPhases);
    this.currentPhaseIndex.set(0);
    this.currentNightPhase.set(shuffledPhases[0] || 'COMPLETE');

    // Iniciar primeiro turno
    this.advanceToNextTurn();
  }

  /**
   * Avança para a próxima sub-fase da noite
   */
  startNextNightPhase(): void {
    const phaseOrder = this.nightPhaseOrder();
    const currentIndex = this.currentPhaseIndex();

    // Se não há fases ou já passou por todas, marcar como completo
    if (phaseOrder.length === 0 || currentIndex >= phaseOrder.length) {
      this.currentNightPhase.set('COMPLETE');
      return;
    }

    // Definir próxima fase da ordem embaralhada
    const nextPhase = phaseOrder[currentIndex];
    this.currentNightPhase.set(nextPhase);
    this.currentPhaseIndex.set(currentIndex + 1);
  }

  /**
   * Verifica se a sub-fase atual está completa
   */
  isCurrentNightPhaseComplete(): boolean {
    const phase = this.currentNightPhase();
    if (!phase || phase === 'COMPLETE') return true;

    // Verificar se todos os jogadores da fase atual agiram
    const currentRolePlayers = this.alivePlayers().filter(p => {
      switch (phase) {
        case 'WEREWOLF_TURN': return p.roleId === 'werewolf';
        case 'SEER_TURN': return p.roleId === 'seer';
        case 'DOCTOR_TURN': return p.roleId === 'doctor';
        case 'WITCH_TURN': return p.roleId === 'witch';
        case 'VILLAGER_TURN': return p.roleId === 'villager';
        default: return false;
      }
    });

    // Se não há jogadores desta role, fase está completa
    if (currentRolePlayers.length === 0) return true;

    // Verificar se todos agiram
    return currentRolePlayers.every(p => p.hasActedThisPhase === true);
  }

  /**
   * Verifica se todos os jogadores vivos agiram na noite
   */
  haveAllPlayersActedInNight(): boolean {
    return this.alivePlayers().every(p => p.hasActedThisPhase === true);
  }

  /**
   * Retorna o próximo jogador que ainda não agiu na noite
   * @deprecated Use advanceToNextTurn() e currentTurnPlayerId
   */
  getNextPlayerToAct(): Player | null {
    return this.alivePlayers().find(p => p.hasActedThisPhase === false) || null;
  }

  /**
   * Avança para o próximo turno na fila noturna
   */
  advanceToNextTurn(): Player | null {
    const queue = this.nightTurnQueue();
    const alive = this.alivePlayers();
    
    // Remover jogadores que já agiram ou morreram da fila
    const remainingQueue = queue.filter(id => {
      const player = alive.find(p => p.id === id);
      return player && !player.hasActedThisPhase;
    });
    
    this.nightTurnQueue.set(remainingQueue);
    
    // Se não há mais jogadores na fila, retornar null
    if (remainingQueue.length === 0) {
      this.currentTurnPlayerId.set(null);
      return null;
    }
    
    // Definir próximo jogador
    const nextPlayerId = remainingQueue[0];
    this.currentTurnPlayerId.set(nextPlayerId);
    
    const nextPlayer = alive.find(p => p.id === nextPlayerId);
    return nextPlayer || null;
  }

  /**
   * Retorna o jogador cujo turno é agora
   */
  getCurrentTurnPlayer(): Player | null {
    const turnPlayerId = this.currentTurnPlayerId();
    if (!turnPlayerId) return null;
    return this.alivePlayers().find(p => p.id === turnPlayerId) || null;
  }

  /**
   * Verifica se um jogador pode agir (é seu turno e ainda não agiu)
   */
  canPlayerAct(playerId: string): boolean {
    const turnPlayerId = this.currentTurnPlayerId();
    if (turnPlayerId !== playerId) return false;
    
    const player = this.players().find(p => p.id === playerId);
    return player ? !player.hasActedThisPhase : false;
  }

  /**
   * Retorna lista de alvos válidos para um jogador
   */
  getValidTargetsFor(playerId: string): Player[] {
    const player = this.players().find(p => p.id === playerId);
    if (!player || !player.roleId || player.status !== 'ALIVE') return [];
    
    const alive = this.alivePlayers();
    
    switch (player.roleId) {
      case 'werewolf':
        // Lobisomens não podem atacar outros lobisomens
        return alive.filter(p => p.roleId !== 'werewolf' && p.id !== playerId);
      
      case 'seer':
        // Vidente não pode investigar a si mesmo
        return alive.filter(p => p.id !== playerId);
      
      case 'doctor':
      case 'witch':
        // Médico e bruxa podem escolher qualquer um
        return alive;
      
      case 'villager':
      case 'hunter':
        // Aldeões e hunters não têm alvos na noite
        return [];
      
      default:
        return [];
    }
  }

  /**
   * Verifica se há alvos válidos para um jogador
   */
  hasValidTargetsFor(playerId: string): boolean {
    return this.getValidTargetsFor(playerId).length > 0;
  }

  /**
   * Inicia a fase do dia
   */
  startDay(): void {
    this.gameState.set('DAY');
    this.timeRemaining.set(this.config().dayDuration);
  }

  /**
   * Inicia a fase de votação
   */
  startVoting(): void {
    this.gameState.set('VOTING');
    this.timeRemaining.set(this.config().votingDuration);
    // Limpar votos anteriores
    this.players.update((players) => players.map((p) => ({ ...p, votedFor: undefined })));
  }

  /**
   * Registra um voto
   */
  vote(voterId: string, targetId: string): void {
    this.updatePlayer(voterId, { votedFor: targetId });
  }

  /**
   * Verifica se todos os jogadores vivos votaram
   */
  haveAllPlayersVoted(): boolean {
    return this.alivePlayers().every(p => p.votedFor !== undefined);
  }

  /**
   * Conta os votos e retorna o resultado
   */
  public countVotes(): VoteResult | null {
    return this.processVotes();
  }

  /**
   * Verifica se o jogo acabou
   */
  public checkGameOver(): void {
    this.checkWinCondition();
  }

  /**
   * Processa o resultado da votação
   */
  processVotes(): VoteResult | null {
    const votes = new Map<string, string[]>();

    // Contar votos
    for (const player of this.alivePlayers()) {
      if (player.votedFor) {
        const current = votes.get(player.votedFor) ?? [];
        votes.set(player.votedFor, [...current, player.id]);
      }
    }

    // Se ninguém votou, retornar null
    if (votes.size === 0) {
      return null;
    }

    // Encontrar o mais votado
    let maxVotes = 0;
    let eliminated: VoteResult | null = null;
    const topVoted: VoteResult[] = [];

    votes.forEach((voters, playerId) => {
      const player = this.players().find((p) => p.id === playerId);
      if (player) {
        const voteResult: VoteResult = {
          playerId,
          playerName: player.name,
          voteCount: voters.length,
          voters,
        };

        if (voters.length > maxVotes) {
          maxVotes = voters.length;
          eliminated = voteResult;
          topVoted.length = 0; // Limpar array
          topVoted.push(voteResult);
        } else if (voters.length === maxVotes) {
          topVoted.push(voteResult);
        }
      }
    });

    // Se houver empate (mais de um jogador com o mesmo número máximo de votos), retornar null
    if (topVoted.length > 1) {
      return null;
    }

    return eliminated;
  }

  /**
   * Elimina um jogador
   */
  eliminatePlayer(playerId: string): void {
    this.updatePlayer(playerId, { status: 'DEAD' });
    this.checkWinCondition();
  }

  /**
   * Verifica condição de vitória
   */
  checkWinCondition(): void {
    const werewolves = this.aliveWerewolves().length;
    const villagers = this.aliveVillagers().length;

    if (werewolves === 0) {
      this.gameState.set('GAME_OVER');
      this.gameResult.set('VILLAGERS_WIN');
    } else if (werewolves >= villagers) {
      this.gameState.set('GAME_OVER');
      this.gameResult.set('WEREWOLVES_WIN');
    }
  }

  /**
   * Reseta o jogo para o estado inicial
   */
  resetGame(): void {
    this.gameState.set('LOBBY');
    this.gameResult.set(null);
    this.currentRound.set(0);
    this.timeRemaining.set(0);
    this.currentNightPhase.set(null);
    this.nightPhaseOrder.set([]);
    this.currentPhaseIndex.set(0);
    this.currentTurnPlayerId.set(null);
    this.nightTurnQueue.set([]);
    this.players.update((players) =>
      players.map((p) => ({
        ...p,
        roleId: undefined,
        status: 'ALIVE' as PlayerStatus,
        votedFor: undefined,
        isProtected: false,
        targetedBy: undefined,
        witchHealUsed: undefined,
        witchPoisonUsed: undefined,
        investigatedRole: undefined,
        hasActedThisPhase: false,
      }))
    );
  }

  // ========== Night Actions ==========

  /**
   * Lobisomens escolhem uma vítima
   */
  werewolfAttack(werewolfId: string, targetId: string): void {
    const target = this.players().find(p => p.id === targetId);
    if (!target || target.status !== 'ALIVE') return;

    this.updatePlayer(targetId, {
      targetedBy: [...(target.targetedBy || []), werewolfId]
    });
  }

  /**
   * Vidente investiga um jogador
   */
  seerInvestigate(seerId: string, targetId: string): void {
    const target = this.players().find(p => p.id === targetId);
    if (!target || !target.roleId) return;

    // Atualiza o vidente com o resultado da investigação
    this.updatePlayer(seerId, {
      investigatedRole: target.roleId,
      lastAction: `investigated_${targetId}`
    });
  }

  /**
   * Médico protege um jogador
   */
  doctorProtect(doctorId: string, targetId: string): void {
    this.updatePlayer(targetId, { isProtected: true });
    this.updatePlayer(doctorId, { lastAction: `protected_${targetId}` });
  }

  /**
   * Bruxa usa poção de cura
   */
  witchHeal(witchId: string, targetId: string): void {
    const witch = this.players().find(p => p.id === witchId);
    if (witch?.witchHealUsed) return;

    this.updatePlayer(targetId, { isProtected: true });
    this.updatePlayer(witchId, {
      witchHealUsed: true,
      lastAction: `healed_${targetId}`
    });
  }

  /**
   * Bruxa usa poção de veneno
   */
  witchPoison(witchId: string, targetId: string): void {
    const witch = this.players().find(p => p.id === witchId);
    if (witch?.witchPoisonUsed) return;

    this.updatePlayer(witchId, {
      witchPoisonUsed: true,
      lastAction: `poisoned_${targetId}`
    });

    // Marca o jogador para ser eliminado
    this.eliminatePlayer(targetId);
  }

  /**
   * Processa as ações da noite (chamado ao final da fase noturna)
   */
  processNightActions(): string[] {
    const events: string[] = [];

    // Verificar ataques de lobisomens
    const attackedPlayers = this.players().filter(p =>
      p.targetedBy && p.targetedBy.length > 0 && p.status === 'ALIVE'
    );

    for (const player of attackedPlayers) {
      if (!player.isProtected) {
        this.eliminatePlayer(player.id);
        // Nota: A mensagem será formatada no componente usando o tema
        events.push(`${player.name} foi eliminado!`);
      } else {
        events.push(`${player.name} foi protegido!`);
      }
    }

    // Limpar estados temporários da noite
    this.players.update(players =>
      players.map(p => ({
        ...p,
        targetedBy: undefined,
        isProtected: false,
      }))
    );

    return events;
  }
}

