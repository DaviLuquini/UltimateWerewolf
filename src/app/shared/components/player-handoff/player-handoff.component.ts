import { Component, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActionBtnComponent } from '../action-btn/action-btn.component';

@Component({
  selector: 'app-player-handoff',
  imports: [CommonModule, ActionBtnComponent],
  template: `
    <div class="handoff-overlay">
      <div class="handoff-content">
        <div class="handoff-icon">👁️‍🗨️</div>
        <h2 class="handoff-title">Passar para: {{ nextPlayerName() }}</h2>
        <p class="handoff-message">{{ message() }}</p>
        
        <div class="handoff-warning">
          <p>⚠️ Certifique-se de que apenas <strong>{{ nextPlayerName() }}</strong> pode ver a tela!</p>
        </div>
        
        <app-action-btn
          label="Estou pronto, continuar"
          variant="primary"
          size="lg"
          (btnClick)="confirm.emit()"
        />
      </div>
    </div>
  `,
  styles: [`
    .handoff-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.95);
      backdrop-filter: blur(20px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      animation: fadeIn 0.3s ease-out;
    }

    .handoff-content {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 48px;
      border-radius: 24px;
      max-width: 500px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      animation: slideUp 0.4s ease-out;
    }

    .handoff-icon {
      font-size: 80px;
      margin-bottom: 24px;
      animation: pulse 2s infinite;
    }

    .handoff-title {
      font-size: 32px;
      font-weight: bold;
      color: white;
      margin-bottom: 16px;
      font-family: var(--font-theme, sans-serif);
    }

    .handoff-message {
      font-size: 18px;
      color: rgba(255, 255, 255, 0.9);
      margin-bottom: 32px;
      line-height: 1.6;
    }

    .handoff-warning {
      background: rgba(255, 255, 255, 0.1);
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 32px;
    }

    .handoff-warning p {
      margin: 0;
      color: white;
      font-size: 14px;
    }

    .handoff-warning strong {
      color: #ffd700;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes slideUp {
      from {
        transform: translateY(30px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    @keyframes pulse {
      0%, 100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.1);
      }
    }
  `]
})
export class PlayerHandoffComponent {
  nextPlayerName = input.required<string>();
  message = input<string>('Prepare-se para sua ação!');
  confirm = output<void>();
}
