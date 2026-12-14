import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

const SEEN_KEY = 'fantasyx.demoTutorialSeen';

// The welcome pop-up of the demo-only build: what the site is and how to get around the demo. It
// opens on a visitor's first visit, and again from the demo banner's help button. The normal build
// never shows it: its visitors chose Try the demo on the import page, so they know what they're in.
@Injectable({ providedIn: 'root' })
export class DemoTutorialService {
  readonly enabled = environment.demoOnly;
  readonly visible = signal(this.enabled && !this.seen());

  open(): void {
    if (this.enabled) this.visible.set(true);
  }

  // Closed by any route (the button, Escape, the mask), so it stays closed on later visits.
  close(): void {
    this.visible.set(false);
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      // localStorage unavailable - it'll just open again next visit.
    }
  }

  private seen(): boolean {
    try {
      return localStorage.getItem(SEEN_KEY) !== null;
    } catch {
      return false;
    }
  }
}
