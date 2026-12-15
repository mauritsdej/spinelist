import { Routes } from '@angular/router';
import { ListPage } from './list/list.page';
import { ScanPage } from './scan/scan.page';
import { BookDetailPage } from './book-detail/book-detail.page';
import { BookFormPage } from './book-form/book-form.page';
import { SettingsPage } from './settings/settings.page';

export const routes: Routes = [
  { path: '', component: ListPage },
  { path: 'scan', component: ScanPage },
  { path: 'nieuw', component: BookFormPage },
  { path: 'boek/:id', component: BookDetailPage },
  { path: 'boek/:id/bewerken', component: BookFormPage },
  { path: 'instellingen', component: SettingsPage },
  { path: '**', redirectTo: '' },
];
