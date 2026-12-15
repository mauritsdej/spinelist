import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <h1>SpineList</h1>
    <a class="button primary" routerLink="/scan">Scannen</a>
  `,
})
export class HomePage {}
