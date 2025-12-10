import {
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-timer',
  imports: [CommonModule],
  templateUrl: './timer.component.html',
  styleUrls: ['./timer.component.css'],
})
export class TimerComponent implements OnDestroy {
  // Inputs
  duration = input.required<number>(); // Duração em segundos
  autoStart = input<boolean>(true);

  // Outputs
  expired = output<void>();

  // State
  private timeLeft = signal<number>(0);
  private isRunning = signal<boolean>(false);
  private intervalId: number | null = null;
  private lastDuration: number = 0;

  // Computed
  minutes = computed(() => Math.floor(this.timeLeft() / 60));
  seconds = computed(() => this.timeLeft() % 60);
  progressPercentage = computed(() => {
    const duration = this.duration();
    const left = this.timeLeft();
    return duration > 0 ? (left / duration) * 100 : 0;
  });

  // Expose Math for template
  protected readonly Math = Math;

  constructor() {
    // Iniciar automaticamente quando duração mudar
    effect(() => {
      const duration = this.duration();
      const autoStart = this.autoStart();

      // Só reinicia se a duração realmente mudou
      if (duration !== this.lastDuration && duration > 0) {
        this.lastDuration = duration;
        this.reset();

        if (autoStart) {
          this.start();
        }
      }
    });
  }

  /**
   * Inicia o contador
   */
  start(): void {
    if (this.isRunning()) return;

    this.timeLeft.set(this.duration());
    this.isRunning.set(true);

    this.intervalId = window.setInterval(() => {
      const currentTime = this.timeLeft();

      if (currentTime <= 0) {
        this.stop();
        this.expired.emit();
      } else {
        this.timeLeft.set(currentTime - 1);
      }
    }, 1000);
  }

  /**
   * Para o contador
   */
  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning.set(false);
  }

  /**
   * Reseta o contador
   */
  reset(): void {
    this.stop();
    this.timeLeft.set(this.duration());
  }

  /**
   * Formata número com zero à esquerda
   */
  formatTime(value: number): string {
    return value.toString().padStart(2, '0');
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
