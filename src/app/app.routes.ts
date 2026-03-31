import { Routes } from '@angular/router';
import { SidebarLayoutComponent } from './sidebar-layout.component';
import { DashboardComponent } from './dashboard.component';
import { CatalogComponent } from './catalog.component';
import { SchemasComponent } from './schemas.component';
import { TablesComponent } from './tables.component';
import { DatasetDetailsComponent } from './dataset-details.component';
import { HealthComponent } from './health.component';
import { ProfileRunDetailsComponent } from './profile-run-details.component';
import { RulesComponent } from './rules.component';
import { RuleCollectionDetailsComponent } from './rule-collection-details.component';
import { AlertsComponent } from './alerts.component';
import { SetupComponent } from './setup.component';
import { setupGuard } from './services/setup.guard';

export const routes: Routes = [
  { path: 'setup', component: SetupComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [setupGuard] },
  {
    path: '',
    component: SidebarLayoutComponent,
    canActivate: [setupGuard],
    children: [
      { path: 'catalog', component: CatalogComponent },
      { path: 'catalog/dataset/:datasetName', component: DatasetDetailsComponent },
      { path: 'schemas', component: SchemasComponent },
      { path: 'tables', component: TablesComponent },
    ],
  },
  { path: 'health', component: HealthComponent, canActivate: [setupGuard] },
  { path: 'health/run/:runId', component: ProfileRunDetailsComponent, canActivate: [setupGuard] },
  { path: 'rules', component: RulesComponent, canActivate: [setupGuard] },
  { path: 'rules/collection/:collectionId', component: RuleCollectionDetailsComponent, canActivate: [setupGuard] },
  { path: 'alerts', component: AlertsComponent, canActivate: [setupGuard] },
];
