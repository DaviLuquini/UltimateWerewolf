import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/lobby/lobby.component').then(m => m.LobbyComponent),
  },
  {
    path: 'game',
    loadComponent: () =>
      import('./features/game-board/game-board.component').then(m => m.GameBoardComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
