// Oyundaki yazılar. v1.4.3: diller config/lang.js'te; burası cihazın dilindeki yazıyı verir.
import { t, up, heroName } from './lang.js';
export const TEXT = {
    pressStart: t('pressStart'),
    stageSelect: t('stageSelect'),
    ready: t('ready'),
    gameOver: t('gameOver'),
    continueHint: t('continueHint'),
    weaponGet: t('weaponGet'),
    paused: t('paused'),
    resume: t('resume'),
    quit: t('quit'),
    backExit: t('backExit'),
    formsHint: t('formsHint'),
    lives: t('lives'),
    resetSave: t('resetSave'),
    doktorLocked: t('doktorLocked'),
    endingTitle: t('endingTitle'),
    endingLines: [t('end1'), t('end2'), t('end3'), '', t('end5')],
    endingHint: t('endingHint')
};
export const PLAYER_UP = up(heroName('buster'));
