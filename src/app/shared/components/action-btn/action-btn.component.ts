import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Variantes de estilo do botão
 */
export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost';

/**
 * Tamanhos do botão
 */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Componente de botão estilizado com suporte a variantes e estados.
 */
@Component({
  selector: 'app-action-btn',
  imports: [CommonModule],
  templateUrl: './action-btn.component.html',
})
export class ActionBtnComponent {
  /** Texto do botão */
  label = input<string>('');

  /** Variante de estilo */
  variant = input<ButtonVariant>('primary');

  /** Tamanho do botão */
  size = input<ButtonSize>('md');

  /** Se o botão está desabilitado */
  disabled = input<boolean>(false);

  /** Se está em estado de loading */
  loading = input<boolean>(false);

  /** Se o botão ocupa toda a largura */
  fullWidth = input<boolean>(false);

  /** Ícone (opcional, texto ou emoji) */
  icon = input<string>('');

  /** Evento de clique */
  btnClick = output<void>();

  /** Classes base do botão */
  protected readonly baseClasses =
    'inline-flex items-center justify-center gap-2 font-bold font-theme-font rounded-xl transition-all duration-200 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none';

  /** Mapeamento de classes por variante */
  protected readonly variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-theme-primary text-white hover:brightness-110 shadow-lg shadow-theme-primary/30',
    secondary:
      'bg-theme-secondary text-white hover:brightness-110 shadow-lg shadow-theme-secondary/30',
    accent:
      'bg-theme-accent text-black hover:brightness-110 shadow-lg shadow-theme-accent/30',
    danger:
      'bg-theme-danger text-white hover:brightness-110 shadow-lg shadow-theme-danger/30',
    ghost:
      'bg-transparent text-theme-text border-2 border-theme-primary hover:bg-theme-primary/20',
  };

  /** Mapeamento de classes por tamanho */
  protected readonly sizeClasses: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  /** Handler de clique */
  protected onClick(): void {
    if (!this.disabled() && !this.loading()) {
      this.btnClick.emit();
    }
  }
}

