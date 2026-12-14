import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { TabsModule } from 'primeng/tabs';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TeamStateService } from './services/team-state.service';
import { SettingsMenuComponent } from './components/settings-menu/settings-menu.component';
import { DemoBannerComponent } from './components/demo-banner/demo-banner.component';
import { DemoModeService } from './services/demo-mode.service';
import { DemoTutorialComponent } from './components/demo-tutorial/demo-tutorial.component';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, TabsModule, ButtonModule, ProgressSpinnerModule, SettingsMenuComponent, DemoBannerComponent, DemoTutorialComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = 'FantasyX';
  private readonly router = inject(Router);

  private readonly teamState = inject(TeamStateService);

  // The tabs only make sense once a team (and its league context) has been imported.
  protected readonly hasTeam = this.teamState.team;
  protected readonly restoring = this.teamState.restoring;
  // The demo banner shows while the demo league is the imported one.
  protected readonly demoActive = inject(DemoModeService).active;
  // The welcome pop-up, in the demo-only build only.
  protected readonly demoOnly = environment.demoOnly;

  // The header supplies the bottom rule, so the tab list drops its own border and background.
  protected readonly tabsTokens = { tablist: { background: 'transparent', borderWidth: '0' } };

  protected readonly tabs = [
    { route: '/team', label: 'My Team', icon: 'pi pi-user' },
    { route: '/matchup', label: 'Matchup', icon: 'pi pi-bolt' },
    { route: '/league', label: 'League', icon: 'pi pi-trophy' },
    { route: '/rankings', label: 'Rankings', icon: 'pi pi-users' },
    { route: '/advice', label: 'Advice', icon: 'pi pi-lightbulb' },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  // No tab is active while viewing another team or its matchup (/team/:teamId, /matchup/:teamId) or the import page.
  // The power rankings page (/league/rankings) belongs to League, NFL game pages (/matchup/game/:id) to Matchup,
  // and each advice tool (/advice/start-sit) to Advice.
  protected readonly activeTab = computed(() => {
    const url = this.url().startsWith('/league/')
      ? '/league'
      : this.url().startsWith('/matchup/game/')
        ? '/matchup'
        : this.url().startsWith('/advice/')
          ? '/advice'
          : this.url();
    return this.tabs.find((t) => t.route === url)?.route ?? '';
  });

  protected navigate(route: string | number | undefined): void {
    if (typeof route === 'string' && route !== this.url()) {
      this.router.navigateByUrl(route);
    }
  }

  protected goToImport(): void {
    this.router.navigateByUrl('/import');
  }
}
