import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UpdateBanner } from './update/update-banner';

@Component({
  imports: [RouterOutlet, UpdateBanner],
  selector: 'app-root',
  template: `
    <app-update-banner />
    <main>
      <router-outlet />
    </main>
  `,
})
export class App {}
