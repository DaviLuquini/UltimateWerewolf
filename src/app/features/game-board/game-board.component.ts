import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { GameEngineService } from '../../core/services/game-engine.service';
import { ThemeService } from '../../core/services/theme.service';
import { NotificationService } from '../../core/services/notification.service';
import { AvatarCardComponent } from '../../shared/components/avatar-card/avatar-card.component';
import { ActionBtnComponent } from '../../shared/components/action-btn/action-btn.component';
import { PlayerHandoffComponent } from '../../shared/components/player-handoff/player-handoff.component';
import { Player, RoleId } from '../../core/models/player.model';

@Component({
  selector: 'app-game-board',
  imports: [
    CommonModule,
    AvatarCardComponent,
    ActionBtnComponent,
    PlayerHandoffComponent,
  ],
  templateUrl: './game-board.component.html',
  styleUrls: ['./game-board.component.css'],
})
export class GameBoardComponent {
  private gameEngine = inject(GameEngineService);
  private themeService = inject(ThemeService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  // Expose services state
  players = this.gameEngine.players;
  gameState = this.gameEngine.gameState;
  currentRound = this.gameEngine.currentRound;
  currentPlayer = this.gameEngine.currentPlayer;
  gameResult = this.gameEngine.gameResult;
  currentNightPhase = this.gameEngine.currentNightPhase;
  currentTurnPlayerId = this.gameEngine.currentTurnPlayerId;
  
  // Computed values
  alivePlayers = this.gameEngine.alivePlayers;
  deadPlayers = this.gameEngine.deadPlayers;
  aliveWerewolves = this.gameEngine.aliveWerewolves;
  aliveVillagers = this.gameEngine.aliveVillagers;
  
  currentTheme = this.themeService.currentTheme;

  // Local state for player selection
  selectedPlayerId: string | null = null;
  
  // Handoff state for pass-and-play
  showHandoff = signal<boolean>(false);
  handoffPlayerName = signal<string>('');

  /**
   * Obtém o título da fase atual
   */
  getPhaseTitle(): string {
    const state = this.gameState();
    switch (state) {
      case 'NIGHT':
        return `Noite ${this.currentRound()}`;
      case 'DAY':
        return `Dia ${this.currentRound()}`;
      case 'VOTING':
        return 'Votação';
      case 'GAME_OVER':
        return 'Fim de Jogo';
      default:
        return '';
    }
  }

  /**
   * Obtém a descrição da fase atual
   */
  getPhaseDescription(): string {
    const state = this.gameState();
    const player = this.currentPlayer();
    
    if (!player) return '';

    switch (state) {
      case 'NIGHT':
        // Mensagens baseadas no turno do jogador
        if (this.isLocalPlayersTurn()) {
          const roleName = this.getRoleName(player.roleId);
          switch (player.roleId) {
            case 'werewolf':
              return `${roleName}s, escolham uma vítima...`;
            case 'seer':
              return `${roleName}, escolha um jogador para investigar...`;
            case 'doctor':
              return `${roleName}, escolha um jogador para proteger...`;
            case 'witch':
              return `${roleName}, você pode usar suas poções...`;
            case 'villager':
            case 'hunter':
              return `${roleName}, confirme que passou pela noite...`;
            default:
              return 'É sua vez de agir!';
          }
        }
        return 'Aguarde enquanto os personagens noturnos agem...';
      case 'DAY':
        const werewolfName = this.getRoleName('werewolf');
        return `Discutam e tentem descobrir quem são os ${werewolfName}s!`;
      case 'VOTING':
        return 'Votem em quem deve ser eliminado.';
      case 'GAME_OVER':
        const villagerName = this.getRoleName('villager');
        const werewolfNameWin = this.getRoleName('werewolf');
        if (this.gameResult() === 'VILLAGERS_WIN') {
          return `Os ${villagerName}s venceram! Todos os ${werewolfNameWin}s foram eliminados.`;
        } else if (this.gameResult() === 'WEREWOLVES_WIN') {
          return `Os ${werewolfNameWin}s venceram! Eles dominaram a vila.`;
        }
        return '';
      default:
        return '';
    }
  }

  /**
   * Seleciona um jogador
   */
  selectPlayer(player: Player): void {
    if (!this.canSelectPlayer(player)) return;
    
    this.selectedPlayerId = player.id;
  }

  /**
   * Verifica se um jogador pode ser selecionado
   */
  canSelectPlayer(player: Player): boolean {
    const state = this.gameState();
    const currentPlayer = this.currentPlayer();
    
    if (!currentPlayer || player.status === 'DEAD') return false;
    if (state === 'DAY' || state === 'GAME_OVER' || state === 'ROLE_REVEAL' || state === 'ASSIGNING_ROLES') return false;

    // Durante votação, todos podem votar (exceto em si mesmos e se já votou)
    if (state === 'VOTING') {
      if (currentPlayer.votedFor) return false; // Já votou
      return player.id !== currentPlayer.id;
    }
    
    // Durante a noite, verificar se é o turno do jogador e se o alvo é válido
    if (state === 'NIGHT') {
      // Só pode selecionar se for o turno dele e ainda não agiu
      if (!this.isLocalPlayersTurn() || currentPlayer.hasActedThisPhase) {
        return false;
      }
      
      // Verificar se o alvo está na lista de alvos válidos
      const validTargets = this.gameEngine.getValidTargetsFor(currentPlayer.id);
      return validTargets.some(p => p.id === player.id);
    }

    return false;
  }

  /**
   * Confirma a ação (votar, atacar, etc.)
   */
  confirmAction(): void {
    if (!this.selectedPlayerId) return;

    const state = this.gameState();
    const currentPlayer = this.currentPlayer();
    
    if (!currentPlayer) return;

    const targetPlayer = this.players().find(p => p.id === this.selectedPlayerId);
    if (!targetPlayer) return;

    if (state === 'VOTING') {
      this.gameEngine.vote(currentPlayer.id, this.selectedPlayerId);
      this.notificationService.success(`Você votou em ${targetPlayer.name}`, 3000);
      
      // Limpar seleção imediatamente
      this.selectedPlayerId = null;
      
      // Verificar se todos votaram (delay para permitir que o signal atualize)
      setTimeout(() => {
        if (this.gameEngine.haveAllPlayersVoted()) {
          // Todos votaram, processar votação após um delay
          setTimeout(() => {
            this.nextPhase();
          }, 1000);
        } else {
          // Passar dispositivo para o próximo votante
          this.setPlayerForVoting();
        }
      }, 200);
      
      return; // Sair cedo para não limpar seleção novamente
    } else if (state === 'NIGHT') {
      // Verificar se o jogador tem um papel definido
      if (!currentPlayer.roleId) return;
      
      // Executar ação baseada no papel do jogador
      switch (currentPlayer.roleId) {
        case 'werewolf':
          this.gameEngine.werewolfAttack(currentPlayer.id, this.selectedPlayerId);
          this.notificationService.info(`Você escolheu atacar ${targetPlayer.name}`, 3000);
          break;
        case 'seer':
          this.gameEngine.seerInvestigate(currentPlayer.id, this.selectedPlayerId);
          // Mostrar resultado da investigação
          const isWerewolf = targetPlayer.roleId === 'werewolf';
          const targetRoleName = this.getRoleName(targetPlayer.roleId);
          this.notificationService.warning(
            `${targetPlayer.name} é ${isWerewolf ? `um ${targetRoleName.toUpperCase()}! 🐺` : `um ${targetRoleName} 👥`}`,
            5000
          );
          break;
        case 'doctor':
          this.gameEngine.doctorProtect(currentPlayer.id, this.selectedPlayerId);
          this.notificationService.success(`Você está protegendo ${targetPlayer.name}`, 3000);
          break;
        case 'witch':
          // Por padrão, usar cura se disponível, senão veneno
          if (!currentPlayer.witchHealUsed) {
            this.gameEngine.witchHeal(currentPlayer.id, this.selectedPlayerId);
            this.notificationService.success(`Você usou a poção de cura em ${targetPlayer.name}`, 3000);
          } else if (!currentPlayer.witchPoisonUsed) {
            this.gameEngine.witchPoison(currentPlayer.id, this.selectedPlayerId);
            this.notificationService.danger(`Você envenenou ${targetPlayer.name}!`, 3000);
          }
          break;
        case 'villager':
          // Villager na fase noturna pode votar em quem deve ser eliminado
          // Mas geralmente só pula o turno, então não precisa fazer nada aqui
          // A ação de votar é apenas na fase de votação diurna
          break;
      }
      
      // Marcar que o jogador agiu nesta fase
      this.gameEngine.updatePlayer(currentPlayer.id, { hasActedThisPhase: true });
      
      // Avançar para o próximo turno
      setTimeout(() => {
        const nextPlayer = this.gameEngine.advanceToNextTurn();
        
        if (!nextPlayer) {
          // Fila vazia, todos agiram - processar noite
          this.nextPhase();
        } else {
          // Passar dispositivo para o próximo jogador
          this.handoffPlayerName.set(nextPlayer.name);
          this.showHandoff.set(true);
          this.gameEngine.setLocalPlayer(nextPlayer.id);
        }
      }, 1500);
    }

    // Limpar seleção
    this.selectedPlayerId = null;
  }

  /**
   * Verifica se pode confirmar ação
   */
  canConfirmAction(): boolean {
    return this.selectedPlayerId !== null;
  }

  /**
   * Avança para próxima fase
   */
  nextPhase(): void {
    const state = this.gameState();
    
    switch (state) {
      case 'NIGHT':
        // Processar ações noturnas antes de avançar para o dia
        const nightEvents = this.gameEngine.processNightActions();
        const werewolfName = this.getRoleName('werewolf');
        
        // Exibir eventos com nomes do tema
        nightEvents.forEach(event => {
          // Substituir referências genéricas por nomes do tema
          const themedEvent = event.replace('foi eliminado!', `foi eliminado pelos ${werewolfName}s!`);
          this.notificationService.warning(themedEvent, 6000);
        });
        
        this.gameEngine.startDay();
        break;
      case 'DAY':
        this.notificationService.info('É hora de votar!', 3000);
        this.gameEngine.startVoting();
        // Passar dispositivo para o primeiro jogador vivo
        this.setPlayerForVoting();
        break;
      case 'VOTING':
        // Contar votos e eliminar jogador
        const result = this.gameEngine.countVotes();
        if (result && result.playerId) {
          const eliminatedPlayer = this.players().find(p => p.id === result.playerId);
          const roleName = this.getRoleName(eliminatedPlayer?.roleId);
          
          this.notificationService.danger(
            `${result.playerName} foi eliminado com ${result.voteCount} votos! Era ${roleName}.`,
            6000
          );
          this.gameEngine.eliminatePlayer(result.playerId);
          
          // Se era o Hunter, permitir vingança
          if (eliminatedPlayer?.roleId === 'hunter') {
            const hunterName = this.getRoleName('hunter');
            this.notificationService.warning(
              `${result.playerName} era o ${hunterName}! Ele pode levar alguém consigo...`,
              5000
            );
            // TODO: Implementar lógica de vingança do Hunter
          }
        } else {
          // Verificar se foi empate ou ninguém votou
          const aliveCount = this.alivePlayers().length;
          const votedCount = this.alivePlayers().filter(p => p.votedFor !== undefined).length;
          
          if (votedCount === 0) {
            this.notificationService.info('Ninguém votou nesta rodada.', 4000);
          } else {
            this.notificationService.warning('Houve um empate na votação! Ninguém foi eliminado.', 5000);
          }
        }
        
        // Verificar fim de jogo
        this.gameEngine.checkGameOver();
        
        // Se o jogo continua, incrementar round e iniciar nova noite
        if (this.gameState() !== 'GAME_OVER') {
          this.gameEngine.currentRound.update(r => r + 1);
          this.notificationService.info('A noite está chegando...', 3000);
          setTimeout(() => {
            this.gameEngine.startNight();
          // Passar dispositivo para o primeiro jogador que deve agir
          setTimeout(() => {
            const firstPlayer = this.gameEngine.getCurrentTurnPlayer();
            if (firstPlayer) {
              this.handoffPlayerName.set(firstPlayer.name);
              this.showHandoff.set(true);
              this.gameEngine.setLocalPlayer(firstPlayer.id);
            }
          }, 500);
          }, 2000);
        }
        break;
    }
  }


  /**
   * Volta para o lobby
   */
  returnToLobby(): void {
    this.gameEngine.resetGame();
    this.router.navigate(['/']);
  }

  /**
   * Obtém o asset da role do jogador atual
   */
  getCurrentPlayerRole() {
    const player = this.currentPlayer();
    if (!player || !player.roleId) return null;
    
    return this.themeService.getRoleAsset(player.roleId);
  }

  /**
   * Verifica se o jogador está selecionado
   */
  isPlayerSelected(playerId: string): boolean {
    return this.selectedPlayerId === playerId;
  }

  /**
   * Determina se a role do jogador deve ser mostrada
   */
  shouldShowRole(player: Player): boolean {
    const currentPlayer = this.currentPlayer();
    const state = this.gameState();
    
    // Sempre mostrar no game over
    if (state === 'GAME_OVER') return true;
    
    // Sempre mostrar a própria role
    if (player.id === currentPlayer?.id) return true;
    
    // Durante a noite, P.E.K.K.As veem outros P.E.K.K.As
    if (state === 'NIGHT' && currentPlayer?.roleId === 'werewolf' && player.roleId === 'werewolf') {
      return true;
    }
    
    return false;
  }

  /**
   * Obtém nome traduzido da role do tema atual
   */
  getRoleName(roleId?: RoleId): string {
    if (!roleId) return 'Desconhecido';
    
    // Usar o nome do tema se disponível
    const roleAsset = this.themeService.getRoleAsset(roleId);
    if (roleAsset) {
      return roleAsset.displayName;
    }
    
    // Fallback para nomes padrão se o tema não tiver a role
    const roleNames: Record<RoleId, string> = {
      werewolf: 'Lobisomem',
      villager: 'Aldeão',
      seer: 'Vidente',
      doctor: 'Médico',
      hunter: 'Caçador',
      witch: 'Bruxa'
    };
    
    return roleNames[roleId] || 'Desconhecido';
  }

  /**
   * Calcula a distribuição de roles baseada no número de jogadores
   * Retorna informações detalhadas com contagem e porcentagem
   */
  getRoleDistribution(playerCount: number): { roleId: RoleId; count: number; percentage: number; name: string }[] {
    // Usar a lógica centralizada do game-engine
    const roles = this.gameEngine.calculateRoleDistribution(playerCount);
    
    // Contar ocorrências de cada role
    const roleCounts = new Map<RoleId, number>();
    roles.forEach(roleId => {
      roleCounts.set(roleId, (roleCounts.get(roleId) || 0) + 1);
    });

    // Converter para array com informações detalhadas
    return Array.from(roleCounts.entries()).map(([roleId, count]) => ({
      roleId,
      count,
      percentage: Math.round((count / playerCount) * 100),
      name: this.getRoleName(roleId)
    }));
  }

  /**
   * Solicita troca de jogador (pass-and-play)
   */
  switchToNextPlayer(playerName: string): void {
    this.handoffPlayerName.set(playerName);
    this.showHandoff.set(true);
  }

  /**
   * Confirma que o próximo jogador está pronto
   */
  onHandoffConfirm(): void {
    this.showHandoff.set(false);
    // Se estiver na fase de votação, garantir que o jogador pode votar
    if (this.gameState() === 'VOTING') {
      // O jogador já foi definido em setPlayerForVoting(), apenas garantir que pode votar
    }
  }

  // ========== Role Reveal Phase ==========

  /**
   * Jogador clica para revelar sua função
   */
  onRevealRole(player: Player): void {
    if (player.hasSeenRole) return;
    
    // Mostra a função para o jogador
    const roleName = this.getRoleName(player.roleId);
    this.notificationService.success(
      `${player.name}, você é: ${roleName}! 🎭`,
      5000
    );
    
    // Marca que o jogador viu sua função
    this.gameEngine.revealRoleToPlayer(player.id);
  }

  /**
   * Verifica se todos os jogadores viram suas funções
   */
  allPlayersHaveSeenRoles(): boolean {
    return this.gameEngine.allPlayersHaveSeenRoles();
  }

  /**
   * Quantidade de jogadores que ainda não viram suas funções
   */
  getRemainingPlayersCount(): number {
    return this.players().filter(p => !p.hasSeenRole).length;
  }

  /**
   * Inicia a fase noturna após todos verem suas funções
   */
  startNightPhase(): void {
    if (!this.allPlayersHaveSeenRoles()) return;
    
    this.notificationService.info('A noite começa... 🌙', 3000);
    this.gameEngine.startNight();
    
    // Passar dispositivo para o primeiro jogador que deve agir
    // Usar setTimeout para garantir que o estado seja atualizado
    setTimeout(() => {
      const firstPlayer = this.gameEngine.getCurrentTurnPlayer();
      if (firstPlayer) {
        this.handoffPlayerName.set(firstPlayer.name);
        this.showHandoff.set(true);
        this.gameEngine.setLocalPlayer(firstPlayer.id);
      }
    }, 500);
  }


  /**
   * Verifica se é o turno do jogador local
   */
  isLocalPlayersTurn(): boolean {
    const currentPlayer = this.currentPlayer();
    const turnPlayerId = this.currentTurnPlayerId();
    
    if (!currentPlayer || !turnPlayerId) return false;
    return currentPlayer.id === turnPlayerId && !currentPlayer.hasActedThisPhase;
  }

  /**
   * Define o próximo jogador para votar
   */
  private setPlayerForVoting(): void {
    // Encontrar primeiro jogador que ainda não votou
    const nextVoter = this.alivePlayers().find(p => p.votedFor === undefined);
    
    if (nextVoter) {
      this.gameEngine.setLocalPlayer(nextVoter.id);
      // Usar setTimeout para garantir que o signal seja atualizado antes de mostrar handoff
      setTimeout(() => {
        this.handoffPlayerName.set(nextVoter.name);
        this.showHandoff.set(true);
      }, 100);
    } else {
      // Todos votaram, processar votação
      setTimeout(() => {
        this.nextPhase();
      }, 500);
    }
  }

  // ========== Night Turn Methods ==========

  /**
   * Verifica se é o turno do jogador atual
   * @deprecated Use isLocalPlayersTurn() instead
   */
  isCurrentPlayerTurn(): boolean {
    return this.isLocalPlayersTurn();
  }

  /**
   * Verifica se há alvos válidos disponíveis para o jogador atual
   */
  hasValidTargets(): boolean {
    const state = this.gameState();
    const currentPlayer = this.currentPlayer();
    
    if (!currentPlayer || state !== 'NIGHT') return false;
    
    // Se já agiu, não há mais alvos válidos
    if (currentPlayer.hasActedThisPhase) return false;
    
    // Usar helper do game engine
    return this.gameEngine.hasValidTargetsFor(currentPlayer.id);
  }

  /**
   * Obtém o label do botão de ação noturna
   */
  getNightActionLabel(): string {
    const player = this.currentPlayer();
    if (!player) return 'Confirmar';
    
    switch (player.roleId) {
      case 'werewolf': return '🐺 Atacar Jogador';
      case 'seer': return '🔮 Investigar';
      case 'doctor': return '💉 Proteger';
      case 'witch': return '🧪 Usar Poção';
      case 'villager': return '👥 Votar';
      default: return 'Confirmar';
    }
  }

  /**
   * Verifica se o jogador pode pular o turno
   */
  canSkipTurn(): boolean {
    const player = this.currentPlayer();
    const state = this.gameState();
    
    if (!player) return false;
    
    // Na fase de votação, ninguém pode pular - todos devem votar
    if (state === 'VOTING') return false;
    
    // Se já agiu, não pode pular novamente
    if (player.hasActedThisPhase) return false;
    
    // Durante a noite, todos os jogadores podem pular (incluindo Goblins e Esqueletos Gigantes)
    // Isso permite que Goblins confirmem que passaram pela noite
    // Mas na votação, todos devem votar obrigatoriamente
    if (state === 'NIGHT') return true;
    
    return false;
  }

  /**
   * Pula o turno do jogador atual
   */
  skipTurn(): void {
    const player = this.currentPlayer();
    if (!player) return;
    
    this.gameEngine.updatePlayer(player.id, { hasActedThisPhase: true });
    this.notificationService.info('Você pulou seu turno', 2000);
    
    // Avançar para o próximo turno
    setTimeout(() => {
      const nextPlayer = this.gameEngine.advanceToNextTurn();
      
      if (!nextPlayer) {
        // Fila vazia, todos agiram - processar noite
        this.nextPhase();
      } else {
        // Passar dispositivo para o próximo jogador
        this.handoffPlayerName.set(nextPlayer.name);
        this.showHandoff.set(true);
        this.gameEngine.setLocalPlayer(nextPlayer.id);
      }
    }, 1000);
  }

  /**
   * Mensagem de espera quando não é o turno do jogador
   */
  getWaitingMessage(): string {
    const player = this.currentPlayer();
    
    if (!player) return '';
    
    // Se já agiu
    if (player.hasActedThisPhase) {
      return '✅ Você já realizou sua ação. Aguarde os outros jogadores.';
    }
    
    // Se é o turno dele
    if (this.isLocalPlayersTurn()) {
      if (player.roleId === 'villager' || player.roleId === 'hunter') {
        const roleName = this.getRoleName(player.roleId);
        return `💤 Você é um ${roleName}. Clique em "Pular Rodada" para confirmar que passou pela noite.`;
      }
      return 'É sua vez de agir!';
    }
    
    // Se for Goblin/Esqueleto Gigante aguardando
    if (player.roleId === 'villager' || player.roleId === 'hunter') {
      const roleName = this.getRoleName(player.roleId);
      return `💤 Você é um ${roleName}. Aguarde enquanto os personagens noturnos agem...`;
    }
    
    return '⏳ Aguarde sua vez...';
  }

  /**
   * Verifica se deve mostrar botão de passar dispositivo
   */
  shouldShowPassDevice(): boolean {
    const player = this.currentPlayer();
    if (!player) return false;
    
    // Se já agiu, pode passar dispositivo
    if (player.hasActedThisPhase) return true;
    
    // Se não é o turno dele, não mostrar (ele precisa agir primeiro)
    if (!this.isLocalPlayersTurn()) return false;
    
    return false;
  }

  /**
   * Passa o dispositivo para o próximo jogador
   */
  passToNextPlayer(): void {
    const players = this.alivePlayers();
    const currentIndex = players.findIndex(p => p.id === this.currentPlayer()?.id);
    const nextIndex = (currentIndex + 1) % players.length;
    const nextPlayer = players[nextIndex];
    
    if (nextPlayer) {
      this.handoffPlayerName.set(nextPlayer.name);
      this.showHandoff.set(true);
      this.gameEngine.setLocalPlayer(nextPlayer.id);
    }
  }
}
