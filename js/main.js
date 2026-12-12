// Potraga za blagom - entry point. Screens live in js/screens/, shared state in js/state.js.

import { showTitle } from './screens/title.js';
import { initTouch } from './ui/keypad.js';

initTouch();
showTitle();
