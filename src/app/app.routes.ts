import { Routes } from '@angular/router';
import { ListPage } from './list/list.page';
import { ScanPage } from './scan/scan.page';
import { BookDetailPage } from './book-detail/book-detail.page';

export const routes: Routes = [
  { path: '', component: ListPage },
  { path: 'scan', component: ScanPage },
  { path: 'boek/:id', component: BookDetailPage },
  { path: '**', redirectTo: '' },
];
