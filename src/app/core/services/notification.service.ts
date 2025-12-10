import { Injectable, signal } from '@angular/core';

export type NotificationType = 'info' | 'success' | 'warning' | 'danger';

export interface Notification {
  id: string;
  message: string;
  type: NotificationType;
  duration?: number; // em milissegundos, undefined = permanente
  timestamp: number;
}

/**
 * Serviço de notificações do jogo
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  /** Lista de notificações ativas */
  public notifications = signal<Notification[]>([]);

  /**
   * Adiciona uma nova notificação
   */
  addNotification(
    message: string,
    type: NotificationType = 'info',
    duration: number = 5000
  ): void {
    const notification: Notification = {
      id: crypto.randomUUID(),
      message,
      type,
      duration,
      timestamp: Date.now(),
    };

    this.notifications.update(list => [...list, notification]);

    // Auto-remover após a duração especificada
    if (duration > 0) {
      setTimeout(() => {
        this.removeNotification(notification.id);
      }, duration);
    }
  }

  /**
   * Remove uma notificação específica
   */
  removeNotification(id: string): void {
    this.notifications.update(list => list.filter(n => n.id !== id));
  }

  /**
   * Limpa todas as notificações
   */
  clearAll(): void {
    this.notifications.set([]);
  }

  /**
   * Atalhos para tipos específicos
   */
  info(message: string, duration?: number): void {
    this.addNotification(message, 'info', duration);
  }

  success(message: string, duration?: number): void {
    this.addNotification(message, 'success', duration);
  }

  warning(message: string, duration?: number): void {
    this.addNotification(message, 'warning', duration);
  }

  danger(message: string, duration?: number): void {
    this.addNotification(message, 'danger', duration);
  }
}
