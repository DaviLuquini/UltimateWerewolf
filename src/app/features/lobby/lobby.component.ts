import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { GameEngineService } from '../../core/services/game-engine.service';
import { ThemeService } from '../../core/services/theme.service';
import { AvatarCardComponent } from '../../shared/components/avatar-card/avatar-card.component';
import { ActionBtnComponent } from '../../shared/components/action-btn/action-btn.component';
import { Player, PlayerStatus } from '../../core/models/player.model';

@Component({
    selector: 'app-lobby',
    imports: [CommonModule, FormsModule, AvatarCardComponent, ActionBtnComponent],
    templateUrl: './lobby.component.html',
    styleUrls: ['./lobby.component.css'],
})
export class LobbyComponent {
    gameEngine = inject(GameEngineService);
    private themeService = inject(ThemeService);
    private router = inject(Router);

    // State
    playerName = signal<string>('');
    isAddingPlayer = signal<boolean>(false);

    // Computed from services
    players = this.gameEngine.players;
    canStartGame = this.gameEngine.canStartGame;
    currentTheme = this.themeService.currentTheme;
    availableThemes = this.themeService.availableThemes;
    config = this.gameEngine.config;

    /**
     * Adiciona um novo jogador
     */
    addPlayer(): void {
        const name = this.playerName().trim();
        if (!name) return;

        this.isAddingPlayer.set(true);

        const player: Player = {
            id: crypto.randomUUID(),
            name,
            avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
            status: 'ALIVE' as PlayerStatus,
            isHost: this.players().length === 0,
        };

        this.gameEngine.addPlayer(player);
        
        // Define o primeiro jogador adicionado como jogador local
        if (this.players().length === 1) {
            this.gameEngine.setLocalPlayer(player.id);
        }
        
        this.playerName.set('');
        this.isAddingPlayer.set(false);
    }

    /**
     * Remove um jogador
     */
    removePlayer(playerId: string): void {
        this.gameEngine.removePlayer(playerId);
    }

    /**
     * Alterna o tema
     */
    switchTheme(themeId: string): void {
        this.themeService.switchTheme(themeId);
    }

    /**
     * Inicia o jogo
     */
    startGame(): void {
        console.log('Starting game...');
        if (!this.canStartGame()) return;
        console.log('Game started!');

        this.gameEngine.startGame();
        this.router.navigate(['/game']);
    }

    /**
     * Verifica se é possível remover um jogador
     */
    canRemovePlayer(): boolean {
        return this.players().length > 0;
    }

    /**
     * Adiciona jogador ao pressionar Enter
     */
    onKeyPress(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            this.addPlayer();
        }
    }
}
