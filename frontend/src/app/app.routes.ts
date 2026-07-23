import { Routes } from '@angular/router';
import { CreateJobComponent } from './components/create-job/create-job.component';
import { GalleryComponent } from './components/gallery/gallery.component';
import { SettingsViewComponent } from './components/settings-view/settings-view.component';

export const routes: Routes = [
  { path: '', redirectTo: 'create', pathMatch: 'full' },
  { path: 'create', component: CreateJobComponent },
  { path: 'gallery', component: GalleryComponent },
  { path: 'jobs', component: CreateJobComponent }, // Handled in container or standalone
  { path: 'settings', component: SettingsViewComponent },
  { path: '**', redirectTo: 'create' },
];
