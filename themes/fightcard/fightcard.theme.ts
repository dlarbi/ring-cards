// The fightcard theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in fightcard.settings.json and the generated fightcard.settings.ts;
// change them with `astryx experimental theme editor set fightcard ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {fightcardSettings} from './fightcard.settings';

export const fightcardTheme = defineTheme({
  extends: fightcardSettings,
  name: 'fightcard',
  motion: {tempo: 0.9, character: 'expressive'},
  // Neutral paints the accent white over dark media; fight-card red stays red over imagery.
  onDark: {tokens: {'--color-accent': '#d7261e'}},
});
