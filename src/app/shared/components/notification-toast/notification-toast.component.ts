import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-toast',
  imports: [CommonModule],
  template: `
    <div class="notification-container">
      @for (notification of notifications(); track notification.id) {
        <div 
          class="notification-toast" 
          [class]="'notification-' + notification.type"
          (click)="removeNotification(notification.id)"
        >
          <div class="notification-content">
            <span class="notification-icon">{{ getIcon(notification.type) }}</span>
            <p class="notification-message">{{ notification.message }}</p>
          </div>
          <button class="notification-close" aria-label="Fechar">✕</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .notification-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-width: 400px;
      pointer-events: none;
    }

    .notification-toast {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 20px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      border-left: 4px solid;
      animation: slideIn 0.3s ease-out;
      pointer-events: all;
      cursor: pointer;
      transition: transform 0.2s;
    }

    .notification-toast:hover {
      transform: translateX(-4px);
    }

    .notification-content {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }

    .notification-icon {
      font-size: 24px;
    }

    .notification-message {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      color: #333;
    }

    .notification-close {
      background: none;
      border: none;
      font-size: 20px;
      color: #999;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background 0.2s, color 0.2s;
    }

    .notification-close:hover {
      background: rgba(0, 0, 0, 0.1);
      color: #333;
    }

    .notification-info {
      border-left-color: #3b82f6;
    }

    .notification-success {
      border-left-color: #10b981;
    }

    .notification-warning {
      border-left-color: #f59e0b;
    }

    .notification-danger {
      border-left-color: #ef4444;
    }

    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @media (max-width: 640px) {
      .notification-container {
        left: 20px;
        right: 20px;
        max-width: none;
      }
    }
  `]
})
export class NotificationToastComponent {
  private notificationService = inject(NotificationService);
  
  notifications = this.notificationService.notifications;

  getIcon(type: string): string {
    switch (type) {
      case 'info': return 'ℹ️';
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'danger': return '❌';
      default: return 'ℹ️';
    }
  }

  removeNotification(id: string): void {
    this.notificationService.removeNotification(id);
  }
}
