import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, filter, forkJoin, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { DemoModeService } from './demo-mode.service';
import { DEMO_LEAGUE_ID } from '../utils/demo';

const ESPN_API = `${environment.apiBaseUrl}/api/espn/`;

// Answers the demo league's backend calls from its fixtures (see DemoModeService), so the demo
// never reaches the backend or ESPN. Only requests for league DEMO_LEAGUE_ID are answered; anything
// else goes on to the backend as usual. A real team is never imported from inside the demo (the
// import page is closed until Exit demo), so a real league never meets demo data.
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  const body = req.body as Record<string, unknown> | null;
  if (!req.url.startsWith(ESPN_API) || body?.['leagueId'] !== DEMO_LEAGUE_ID) {
    return next(req);
  }

  // Shaped like the backend's problem answers, which the pages read their messages from.
  const notInDemo = (status: number) =>
    new HttpErrorResponse({ status, url: req.url, error: { title: 'That isn’t part of the demo league.' } });

  const route = inject(DemoModeService).route(req.url.slice(ESPN_API.length), body);
  if (!route) {
    return throwError(() => notInDemo(404));
  }
  const fixture = (path: string) => next(new HttpRequest('GET', path, { responseType: 'json' }));
  const answer = route.with
    ? // An answer drawn from two fixtures: both are fetched, and select makes one answer of them.
      forkJoin([route.path, route.with].map((path) => fixture(path).pipe(filter((e): e is HttpResponse<unknown> => e instanceof HttpResponse)))).pipe(
        map(([main, other]) => main.clone({ body: route.select ? route.select(main.body, other.body) : main.body })),
      )
    : fixture(route.path).pipe(
        map((event) => (event instanceof HttpResponse && route.select ? event.clone({ body: route.select(event.body) }) : event)),
      );
  return answer.pipe(catchError((err: HttpErrorResponse) => throwError(() => notInDemo(err.status || 404))));
};
