import { Pipe, PipeTransform } from '@angular/core';
import { shortName } from '../utils/player-format';

// "Christian McCaffrey" as "C. McCaffrey", for the phone layout's player lists.
@Pipe({ name: 'shortName', standalone: true })
export class ShortNamePipe implements PipeTransform {
  transform(player: { fullName: string; isTeamLogo?: boolean }): string {
    return shortName(player);
  }
}
