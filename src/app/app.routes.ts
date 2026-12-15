import { Routes } from '@angular/router';
import { HomePage } from './home/home.page';
import { ScanPage } from './scan/scan.page';

export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'scan', component: ScanPage },
  { path: '**', redirectTo: '' },
];
