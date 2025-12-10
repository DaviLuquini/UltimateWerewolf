import { Injectable, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { GameTheme } from '../models/theme.model';
import { CLASH_THEME } from '../data/clash-royale.theme';
import { LOL_THEME } from '../data/lol.theme';

/**
 * Serviço responsável por gerenciar temas dinâmicos.
 * Injeta variáveis CSS no :root do documento, fazendo o Tailwind v4 reagir automaticamente.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private document = inject(DOCUMENT);

  /** Tema atualmente ativo */
  public currentTheme = signal<GameTheme>(CLASH_THEME);

  /** Lista de temas disponíveis */
  public readonly availableThemes: GameTheme[] = [CLASH_THEME, LOL_THEME];

  /**
   * Carrega um tema aplicando suas variáveis CSS no :root
   */
  loadTheme(theme: GameTheme): void {
    // Aplica cada variável de estilo no elemento root
    for (const [key, value] of Object.entries(theme.styles)) {
      this.document.documentElement.style.setProperty(key, value);
    }

    // Atualiza o signal do tema atual
    this.currentTheme.set(theme);
  }

  /**
   * Alterna para um tema específico pelo ID
   */
  switchTheme(themeId: string): void {
    const theme = this.availableThemes.find((t) => t.id === themeId);
    if (theme) {
      this.loadTheme(theme);
    } else {
      console.warn(`[ThemeService] Tema "${themeId}" não encontrado.`);
    }
  }

  /**
   * Obtém os assets do papel (role) para o tema atual
   */
  getRoleAsset(roleId: string) {
    return this.currentTheme().roles[roleId] ?? null;
  }

  /**
   * Inicializa o serviço com o tema padrão (Clash Royale)
   */
  init(): void {
    this.loadTheme(CLASH_THEME);
  }
}

