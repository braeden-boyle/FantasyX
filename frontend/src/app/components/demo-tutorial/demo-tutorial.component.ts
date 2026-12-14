import { Component, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DemoTutorialService } from '../../services/demo-tutorial.service';

// The demo-only build's welcome pop-up: what FantasyX is, what the demo league is, and how to get
// around it. See DemoTutorialService for when it opens.
@Component({
  selector: 'app-demo-tutorial',
  standalone: true,
  imports: [ButtonModule, DialogModule],
  template: `
    <p-dialog
      [visible]="tutorial.visible()"
      (visibleChange)="$event || tutorial.close()"
      [modal]="true"
      [dismissableMask]="true"
      [draggable]="false"
      [resizable]="false"
      [style]="{ width: '34rem' }"
      [breakpoints]="{ '640px': '95vw' }"
      header="Welcome to the FantasyX demo"
    >
      <div class="flex flex-col gap-5 text-sm leading-relaxed">
        <p>
          FantasyX is a dashboard for ESPN fantasy football leagues. You're looking at week 13 of a real league, with
          made-up team and manager names. The NFL players, stats and projections are real.
        </p>

        <section class="flex flex-col gap-2">
          <h3 class="font-semibold">Look around</h3>
          <ul class="tutorial-list">
            <li><i class="pi pi-user" aria-hidden="true"></i><span><b>My Team</b>: your roster. Click a player for their game log.</span></li>
            <li><i class="pi pi-bolt" aria-hidden="true"></i><span><b>Matchup</b>: this week's head-to-head, with live win probability and the NFL games.</span></li>
            <li><i class="pi pi-trophy" aria-hidden="true"></i><span><b>League</b>: standings, power rankings and playoff odds.</span></li>
            <li><i class="pi pi-users" aria-hidden="true"></i><span><b>Rankings</b>: every player by rest-of-season value.</span></li>
            <li><i class="pi pi-lightbulb" aria-hidden="true"></i><span><b>Advice</b>: start/sit, waiver pickups and trade ideas.</span></li>
          </ul>
        </section>

        <section class="flex flex-col gap-2">
          <h3 class="font-semibold">Drive the demo</h3>
          <p>The strip under the header controls the demo league:</p>
          <ul class="tutorial-list">
            <li><i class="pi pi-calendar" aria-hidden="true"></i><span><b>Mid-week</b> is Saturday, before kickoff: the time for lineup and roster moves.</span></li>
            <li><i class="pi pi-play" aria-hidden="true"></i><span><b>Game day</b> replays that Sunday, 10 minutes of games per real minute. <b>Skip ahead</b> and <b>Restart</b> move the clock.</span></li>
            <li><i class="pi pi-sort-alt" aria-hidden="true"></i><span>Pick any <b>team</b> in the league to see it as its manager.</span></li>
          </ul>
        </section>
      </div>

      <ng-template #footer>
        <p-button label="Start exploring" icon="pi pi-arrow-right" iconPos="right" (onClick)="tutorial.close()" />
      </ng-template>
    </p-dialog>
  `,
  styles: `
    /* Tailwind's preflight is off, so the browser's own margins are still on these. */
    p,
    h3,
    ul {
      margin: 0;
    }

    h3 {
      font-size: 0.9375rem;
    }

    .tutorial-list {
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .tutorial-list li {
      display: flex;
      gap: 0.625rem;
      align-items: baseline;
    }

    .tutorial-list i {
      flex-shrink: 0;
      width: 1rem;
      font-size: 0.8125rem;
      color: var(--p-primary-color);
    }
  `,
})
export class DemoTutorialComponent {
  protected readonly tutorial = inject(DemoTutorialService);
}
