import { Component, input, output, computed } from '@angular/core';
import { Player } from '../../../core/models/player.model';

/**
 * Componente de card do jogador.
 * Exibe avatar, nome, status (vivo/morto) e suporta seleção.
 */
@Component({
  selector: 'app-avatar-card',
  standalone: true,
  templateUrl: './avatar-card.component.html',
})
export class AvatarCardComponent {
  /** Dados do jogador */
  player = input.required<Player>();

  /** Se o jogador está vivo */
  isAlive = input<boolean>(true);

  /** Se o card está selecionado */
  selected = input<boolean>(false);
  isSelected = input<boolean>(false);

  /** Se deve mostrar o papel do jogador */
  showRole = input<boolean>(false);

  /** Se o card é clicável */
  clickable = input<boolean>(true);
  isClickable = input<boolean>(true);

  /** Evento emitido quando o card é clicado */
  cardClick = output<Player>();
  btnClick = output<Player>();

  /** Imagem padrão caso não haja avatar ou role image */
  protected readonly defaultAvatar = 'https://api.dicebear.com/7.x/adventurer/svg?seed=';

  /** URL do avatar calculada */
  protected avatarUrl = computed(() => {
    const p = this.player();
    return p.roleImage ?? p.avatarUrl ?? `${this.defaultAvatar}${p.name}`;
  });

  /** Handler de clique no card */
  protected onCardClick(): void {
    if (this.clickable() || this.isClickable()) {
      this.cardClick.emit(this.player());
      this.btnClick.emit(this.player());
    }
  }
}

