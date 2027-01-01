import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import type { Texts } from './en';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('de');
const SCALES = 'Dein Schadensbonus zählt mit.';
const rarity: Record<Rarity, string> = { common: 'Gewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär' };
const slot: Record<GearSlot, string> = { helmet: 'Helm', suit: 'Anzug', boots: 'Stiefel', core: 'Kern' };
const enemy: Record<EnemyId, string> = {
  grub: 'Larve', spitter: 'Spucker', hopper: 'Hüpfer', brute: 'Brocken', dasher: 'Stürmer', bomber: 'Sprenger',
  shielder: 'Schildträger', burrower: 'Wühler', broodmother: 'Brutmutter', floater: 'Schweber',
  boss_hive: 'Schwarmmatriarchin', boss_magma: 'Magmakoloss', boss_frost: 'Frostwyrm',
  goblin: 'Julkobold', snowman: 'Schneemann', present: 'Tickendes Geschenk', yulecat: 'Julkatze', wraith: 'Frostgeist', krampus: 'Krampus', icegolem: 'Eisgolem',
  boss_humbug: 'Baron Humbug',
  mask: 'Tempelmaske', sentinel: 'Steinwächter', totem: 'Totem', boss_titan: 'Tempeltitan',
  rat: 'Gruftratte', archer: 'Toter Schütze', gargoyle: 'Gargoyle', knight: 'Schwarzer Ritter', boss_king: 'Verfluchter König',
};
/** For the start of a sentence. */
const theBoss: Record<BossId, string> = { boss_hive: 'Die Schwarmmatriarchin', boss_magma: 'Der Magmakoloss', boss_frost: 'Der Frostwyrm', boss_humbug: 'Baron Humbug', boss_titan: 'Der Tempeltitan', boss_king: 'Der Verfluchte König' };
const planets: PlanetTexts = {
  mossara: { name: 'Mossara', tagline: 'Der atmende Dschungel', about: 'Leuchtende Pilze, warmer Nebel und ein Schwarm, der dich bemerkt hat.' },
  ruinara: { name: 'Ruinara', tagline: 'Der verschlungene Tempel', about: 'Der Dschungel hat sich diese Stadt zurückgeholt. Manche Statuen schlafen nur.' },
  cindral: { name: 'Cindral', tagline: 'Der geborstene Ofen', about: 'Schwarzer Basalt über einem glühenden Kern. Pass auf, wohin du trittst.' },
  glacius: { name: 'Glacius', tagline: 'Der stille Splitter', about: 'Kristall und totes Licht. Das Eis ist dünn, und darunter schwimmt etwas.' },
  arkholm: { name: 'Arkholm', tagline: 'Die letzte Burg', about: 'Der König hat das Licht gestohlen und die Tore verschlossen. Seine Wachen schlafen nie, denn sie sind tot.' },
  yulheim: { name: 'Yulheim', tagline: 'Die längste Nacht', about: 'Jemand hat die Geschenke gestohlen. Santa schickt seine besten Elfen los. Vorsicht, heißer Kakao.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Sternenblaster', about: () => 'Verlässliche Plasmabolzen. Genau, gleichmäßig, lässt dich nie im Stich.' },
  scatter: { name: 'Schrotschlund', about: () => 'Eine breite Ladung Schrot, die den Schwarm zurückwirft. Aus der Nähe tödlich.' },
  pulse: { name: 'Pulsnadler', about: () => 'Ein Strom winziger Bolzen. Sehr schnell, etwas ungenau.' },
  rail: { name: 'Schienenlanze', about: () => 'Langsam und schwer. Der Strahl trifft sofort und geht durch jeden Gegner in der Linie.' },
  arc: { name: 'Blitzspule', about: ({ weapons: { arc } }) => `Der Blitz findet sein Ziel selbst und springt dann auf ${arc.jumps} weitere, über jede Deckung hinweg. ${arc.shock} Chance auf Schock.` },
  launcher: { name: 'Bumm-Rohr', about: ({ weapons: { launcher } }) => `Raketen, die im Umkreis von ${launcher.radius} m explodieren, beim Aufprall oder am Ende des Flugs.` },
  flamer: { name: 'Drachenspucke', about: () => 'Ein kurzer Feuerkegel, der durch alles hindurchgeht und es anzündet.' },
  disc: { name: 'Bumerangscheibe', about: () => 'Schneidet auf dem Hinweg durch die Gegner und auf dem Rückweg zu dir noch einmal.' },
  snowball: { name: 'Schneeballwerfer', about: ({ weapons: { snowball } }) => `Formt und verschießt Schneebälle. ${snowball.chill} davon kühlen: Kalte Gegner sind langsam, und nach genug Treffern frieren sie ein.` },
  icicle: { name: 'Eiszapfenbogen', about: ({ weapons: { icicle } }) => `Lang, spitz und schnell. Jeder Eiszapfen geht durch ${icicle.pierce} Gegner und bleibt im nächsten stecken.` },
  cane: { name: 'Zuckerstange', about: () => 'Zwei Zuckerstangen fliegen als Gabel los, schneiden durch die Menge und kommen zu dir zurück.' },
  gift: { name: 'Geschenkmörser', about: ({ weapons: { gift } }) => `Wirft ein Geschenk über jedes Hindernis. Es landet auf dem Ziel und explodiert im Umkreis von ${gift.radius} m.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Überladene Zellen' },
  cycler: { name: 'Schneller Verschluss', about: () => 'Waffen kühlen und laden auch schneller.' },
  hide: { name: 'Dicke Haut' },
  knit: { name: 'Langsame Heilung' },
  plating: { name: 'Panzeranzug' },
  boots: { name: 'Leichter Schritt' },
  optics: { name: 'Scharfe Optik' },
  springs: { name: 'Gespannte Federn' },
  tractor: { name: 'Traktorfeld' },
  scavenger: { name: 'Schrottsammler' },
  barrels: { name: 'Heiße Läufe' },
  luck: { name: 'Glücksstern', about: () => 'Bessere Seltenheit bei Karten und Ausrüstung.' },
  edge: { name: 'Scharfe Kante' },
  burst: { name: 'Breite Explosion', about: ({ upgrades: { burst } }) => `Wirkt auf ${join(burst.weapons, 'und')} und auf die Reichweite von Explosionen und Auren aus Upgrades und Ausrüstung.` },
  drill: { name: 'Bohrspitzen', about: ({ upgrades: { drill } }) => `Schüsse gehen durch 1 Gegner mehr. ${drill.arc ? 'Die Blitzspule springt stattdessen einmal öfter. ' : ''}Schon jetzt durch alles: ${join(drill.endless, 'und')}.` },
  leech: { name: 'Egelspule', about: ({ upgrades: { leech } }) => `Höchstens ${leech.cap} Leben pro Sekunde.` },
  incendiary: { name: 'Brandspitzen', about: ({ upgrades: { incendiary: u } }) => `Schüsse zünden Gegner mit ${u.chance} Chance an. Jede weitere Karte gibt ${u.chance} dazu.` },
  shockwave: { name: 'Überschall-Dash', about: ({ upgrades: { shockwave: u } }) => `Am Ende eines Dashs bekommt alles im Umkreis von ${u.radius} m ${u.damage} Schaden und wird zurückgeworfen. Jede weitere Karte gibt ${u.damage} dazu. ${SCALES}` },
  thorns: { name: 'Trotzpanzer', about: ({ upgrades: { thorns: u } }) => `Wenn dich ein Gegner trifft, bekommt alles im Umkreis von ${u.radius} m ${u.damage} Schaden. Jede weitere Karte gibt ${u.damage} dazu. ${SCALES}` },
  streak: { name: 'Blutrausch', about: ({ upgrades: { streak: u } }) => `Jeder Kill gibt für ${u.time} s ${u.perKill} Lauftempo und Feuerrate, bis zu ${u.kills} Kills. Jede weitere Karte gibt ${u.perKill} pro Kill dazu.` },
  homing: { name: 'Suchchips', about: ({ upgrades: { homing } }) => `Schüsse biegen zum nächsten Gegner ab. Die zweite Karte verdoppelt das Tempo der Drehung. Nicht für ${join(homing.not, 'und')}.` },
  split: { name: 'Geteilte Kammer', about: ({ upgrades: { split: u } }) => `Alle Projektile eines Schusses machen zusammen ${u.bonus} mehr Grundschaden.${u.arc ? ' Die Blitzspule bekommt den Schaden ohne das Projektil.' : ''}` },
  volatile: { name: 'Instabile Munition', about: ({ upgrades: { volatile: u } }) => `Jeder ${u.every}. Schuss explodiert im Umkreis von ${u.radius} m mit dem Schaden des Schusses. Jede weitere Karte braucht 1 Schuss weniger. ${u.rockets ? 'Raketen' : 'Geschenke'} bekommen stattdessen so viel Radius dazu.` },
  drone: { name: 'Orbitdrohne', about: ({ upgrades: { drone: u } }) => `Eine Drohne kreist um dich und schießt alle ${u.period} s auf den nächsten Gegner im Umkreis von ${u.range} m: ${u.damage} Schaden. Jede weitere Karte gibt eine Drohne dazu. ${SCALES}` },
  wildfire: { name: 'Lauffeuer', about: ({ upgrades: { wildfire: u } }) => `Ein brennender Gegner explodiert, wenn er stirbt: ${u.damage} Schaden im Umkreis von ${u.radius} m, und das Feuer breitet sich aus. Die zweite Karte verdoppelt den Schaden. ${SCALES}` },
  chill: { name: 'Kältefeld', about: ({ upgrades: { chill: u } }) => `Gegner im Umkreis von ${u.radius} m sind langsamer und bekommen ${u.dps} Schaden pro Sekunde. Nach ${u.after} s darin frieren sie für ${u.frozen} s ein, außer Bosse. Jede weitere Karte gibt ${u.dps} Schaden und ${u.perStack} m dazu. ${SCALES}` },
  execute: { name: 'Letzte Mahnung', about: ({ upgrades: { execute: u } }) => `Deine Treffer erledigen Gegner unter ${u.below} Leben sofort. Keine Bosse. Mit der zweiten Karte unter ${u.below2}.` },
  storm: { name: 'Sturmkrits', about: ({ upgrades: { storm: u } }) => `Kritische Treffer schleudern Blitze auf ${u.targets} Gegner im Umkreis von ${u.radius} m, mit ${u.share} des Treffers. Jede weitere Karte gibt ein Ziel dazu.` },
  glass: { name: 'Herz aus Glas' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Jeder aufgesammelte Schrott gibt für ${g.time} s ${g.perScrap} Feuerrate, bis zu ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `Je weniger Leben du hast, desto härter triffst du: bis zu ${g.max} mehr Schaden.`,
  second_wind: ({ gear: { second_wind: g } }) => `Einmal pro Welle lässt dir ein tödlicher Treffer ${g.hp} Leben und macht dich ${g.immune} s unverwundbar.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `Wenn dich ein Gegner trifft, bekommt alles im Umkreis von ${g.radius} m ${g.damage} Schaden und wird ${g.slow} s langsamer. ${g.cooldown} s Abklingzeit. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `Du hinterlässt für ${g.time} s eine brennende Spur: ${g.dps} Schaden pro Sekunde. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Jeder Kill verkürzt die Abklingzeit des Dashs um ${g.refund} s.`,
  nova: ({ gear: { nova: g } }) => `Alle ${g.period} s trifft ein Puls Gegner im Umkreis von ${g.radius} m mit ${g.damage} Schaden. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Ein Waffenwechsel gibt für ${g.time} s ${g.damage} mehr Schaden.`,
};
const stats: StatTexts = {
  maxHp: 'Max. Leben', regen: 'Regeneration', armor: 'Panzerung', moveSpeed: 'Lauftempo', dashCooldown: 'Dash-Abklingzeit', damage: 'Schaden', fireRate: 'Feuerrate',
  critChance: 'Krit-Chance', critDamage: 'Krit-Schaden', projectileCount: 'Extraschüsse', pierce: 'Durchschlag', projectileSpeed: 'Schusstempo', area: 'Explosionsradius',
  lifesteal: 'Lebensraub', pickupRadius: 'Sammelradius', scrapGain: 'Schrottausbeute', luck: 'Glück',
};
const bonus: StatTexts = {
  maxHp: 'max. Leben', regen: 'Leben pro Sekunde', armor: 'weniger erlittener Schaden', moveSpeed: 'Lauftempo', dashCooldown: 'Dash-Abklingzeit', damage: 'Schaden', fireRate: 'Feuerrate',
  critChance: 'Krit-Chance', critDamage: 'Krit-Schaden', projectileCount: 'Projektil', pierce: 'Durchschlag', projectileSpeed: 'Schusstempo', area: 'Explosionsradius',
  lifesteal: 'des Schadens kommen als Leben zurück', pickupRadius: 'Sammelradius', scrapGain: 'Schrott', luck: 'Glück',
};
const waves = (w: number) => `${w} ${n(w, 'Welle', 'Wellen')}`;

export const de: Texts = {
  decimal: ',',
  units: { perSecond: '/s', speed: ' m/s', metres: ' m', seconds: ' s' },
  // nouns keep their capital letter
  inline: (label) => label,
  rarity, slot, enemy, planets, weapons, upgrades,
  feed: {
    heat: { name: 'Schüsse bis zur Überhitzung', about: 'Lass sie vorher abkühlen: nach der Überhitzung dauert es länger.' },
    clip: { name: 'Magazin', about: 'Lädt nach, wenn es leer ist. In der Hand oder auf dem Rücken.' },
    charge: { name: 'Ladungen', about: 'Sie kommen von selbst zurück.' },
  },
  gear: {
    name: gearNames({
      nouns: {
        visor: ['n', 'Visier'], dome: ['f', 'Kuppel'], fishbowl: ['n', 'Goldfischglas'], crown: ['f', 'Krone'],
        suit: ['m', 'Anzug'], carapace: ['m', 'Panzer'], shell: ['f', 'Hülle'], harness: ['m', 'Harnisch'],
        boots: ['pl', 'Stiefel'], treads: ['pl', 'Treter'], stompers: ['pl', 'Stampfer'], skippers: ['pl', 'Springer'],
        core: ['m', 'Kern'], reactor: ['m', 'Reaktor'], cell: ['f', 'Zelle'], heart: ['n', 'Herz'],
      },
      prefixes: {
        worn: ['Abgenutzter', 'Abgenutzte', 'Abgenutztes', 'Abgenutzte'], patched: ['Geflickter', 'Geflickte', 'Geflicktes', 'Geflickte'], dented: ['Verbeulter', 'Verbeulte', 'Verbeultes', 'Verbeulte'],
        issue: ['Dienstlicher', 'Dienstliche', 'Dienstliches', 'Dienstliche'], spare: ['Übriger', 'Übrige', 'Übriges', 'Übrige'],
        tuned: ['Getunter', 'Getunte', 'Getuntes', 'Getunte'], polished: ['Polierter', 'Polierte', 'Poliertes', 'Polierte'],
        scout: ['Flinker', 'Flinke', 'Flinkes', 'Flinke'], reinforced: ['Verstärkter', 'Verstärkte', 'Verstärktes', 'Verstärkte'], charged: ['Geladener', 'Geladene', 'Geladenes', 'Geladene'],
        void: ['Abgründiger', 'Abgründige', 'Abgründiges', 'Abgründige'], prism: ['Prismatischer', 'Prismatische', 'Prismatisches', 'Prismatische'], gravity: ['Schwerer', 'Schwere', 'Schweres', 'Schwere'],
        phantom: ['Geisterhafter', 'Geisterhafte', 'Geisterhaftes', 'Geisterhafte'], comet: ['Kometenschneller', 'Kometenschnelle', 'Kometenschnelles', 'Kometenschnelle'],
        singularity: ['Singulärer', 'Singuläre', 'Singuläres', 'Singuläre'], starborn: ['Sterngeborener', 'Sterngeborene', 'Sterngeborenes', 'Sterngeborene'],
        eclipse: ['Verfinsterter', 'Verfinsterte', 'Verfinstertes', 'Verfinsterte'], supernova: ['Berstender', 'Berstende', 'Berstendes', 'Berstende'], eternal: ['Ewiger', 'Ewige', 'Ewiges', 'Ewige'],
      },
      effects: {
        scrap_rush: 'der Elster', berserk: 'der Wut', second_wind: 'des zweiten Atems', frost_shell: 'des Schwarzeises',
        ember_trail: 'der Glut', phase_soles: 'des Augenblicks', nova: 'der Nova', quickdraw: 'der schnellen Hand',
      },
    }),
    kind: (r, s) => `${rarity[r]}${s === 'boots' ? 'e' : 'er'} ${slot[s]}`,
    effects: gearEffects,
  },
  stats, bonus,

  ui: {
    on: 'An', off: 'Aus', back: 'Zurück', close: 'Schließen', done: 'Fertig', settings: 'Einstellungen', controls: 'Steuerung', inventory: 'Inventar', pause: 'Pause', dash: 'Dash',
    fullscreen: 'Vollbild', coop: 'Koop', kills: 'Kills', damage: 'Schaden',
    level: (lv) => `St. ${lv}`,
    taken: (now, max) => `${now} von ${max} genommen`,
    gun: (r, lv) => `${rarity[r]}, Stufe ${lv}`,
    upgrade: (r, now, max) => `${rarity[r]}, ${now} von ${max} genommen`,
    player: (i) => `Spieler ${i}`,
    noPad: 'Kein Gamepad. Drück eine Taste auf einem.',
  },
  menu: {
    play: 'Spielen', locked: 'Gesperrt', holidayUntil: 'Bis 1. März', waves,
    clearFirst: (p: PlanetId) => `Erst ${planets[p].name}`,
    facts: (boss: BossId, strength) => `Boss: ${enemy[boss]}. Stärke der Gegner ×${strength}.`,
  },
  settings: {
    language: 'Sprache', sound: 'Ton', combat: 'Kampf', picture: 'Bild',
    master: 'Gesamtlautstärke', sfx: 'Effekte', music: 'Musik',
    autoFire: 'Autofeuer', autoFireHint: 'Schießt, ohne dass du die Taste hältst', autoAim: 'Autozielen', autoAimHint: 'Zielt auf den nächsten Gegner, nicht zur Maus',
    damageNumbers: 'Schadenszahlen', vibration: 'Vibration', vibrationHint: 'Rütteln von Gamepad und Handy',
    quality: 'Qualität', qualityHint: 'Stell sie runter, wenn das Spiel ruckelt', low: 'Niedrig', medium: 'Mittel', high: 'Hoch',
    cameraZoom: 'Kameraabstand', screenShake: 'Bildwackeln', showFps: 'FPS-Anzeige',
    fullscreenHint: 'F schaltet es jederzeit an und aus', fullscreenRefused: 'Der Browser will dafür einen Klick oder die Taste F',
    reset: 'Zurücksetzen',
  },
  controls: {
    mouse: 'Tastatur', mouseNote: 'In Menüs gehen auch Pfeiltasten und Enter.',
    gamepad: 'Gamepad', gamepadNote: 'Jedes Pad im Xbox-Stil. Drück eine Taste, um es zu wecken.',
    touch: 'Touch', touchNote: 'Die Sticks erscheinen dort, wo deine Daumen landen.',
    move: 'Laufen', aim: 'Zielen', fire: 'Schießen', dash: 'Dash durch Gefahr', switchGun: 'Waffe wechseln', reload: 'Früher nachladen', tapAgain: 'Waffe in der Hand antippen', gear: 'Ausrüstung und Werte', debug: 'Debug-Panel',
    nextGun: 'Nächste oder vorige Waffe', menus: 'Wählen und zurück in Menüs', reroll: 'Neue Karten, Ausrüstung verschrotten',
    aimFire: 'Zielen und schießen', nearest: 'Auf den nächsten Gegner zielen',
    mouseMove: 'Bewegen', holdLeft: 'Links halten', wheel: 'Mausrad', leftThumb: 'Linker Daumen', rightThumb: 'Rechter Daumen', thumbOff: 'Rechter Daumen weg', bigButton: 'Großer Knopf', tapGun: 'Waffe antippen', topRight: 'Oben rechts',
  },
  pause: {
    title: 'Pause', resume: 'Weiter', restart: 'Neu starten', quit: 'Zum Hauptmenü', loseRun: 'Lauf aufgeben?', debug: 'Debug-Panel',
    where: (p, wave, total) => `${planets[p].name}, Welle ${wave} von ${total}`,
    run: (time, kills) => `${time} gespielt, ${kills} Kills`,
    padLost: 'hat kein Gamepad mehr. Drück eine Taste darauf oder auf einem anderen.',
  },
  lobby: {
    start: 'Start', rules: 'Zwei bis vier Spieler auf einem Bildschirm. Zu zweit kann einer Tastatur und Maus nehmen.', needTwo: 'Für Koop braucht es mindestens zwei Spieler.',
    keyboard: 'Tastatur und Maus', gamepad: 'Gamepad', leave: 'Verlassen', or: 'oder', toJoin: 'zum Mitspielen',
    landing: (p) => `Landung auf ${planets[p].name}.`,
    padGone: 'Ein Gamepad wurde getrennt.', padUnknown: 'Der Browser kennt die Tastenbelegung dieses Gamepads nicht. Nimm einen anderen Browser oder ein Pad im Xbox-Stil.',
    full: 'Alle vier Plätze sind belegt.', keyboardForTwo: 'Die Tastatur geht nur in einem Spiel zu zweit.',
    keyboardOut: 'Zu dritt oder viert braucht jeder ein Gamepad. Nimm erst die Tastatur raus: Drück Esc.',
  },
  hud: {
    wave: (w, total) => `Welle ${w}/${total}`,
    putOn: 'angelegt', blocked: 'Geblockt', isDown: 'Am Boden', youAreDown: 'Du bist am Boden', helpComes: 'Ein Mitspieler neben dir hilft dir auf.',
    mate: (i, down, dist) => `S${i} ${!down ? dist : dist ? `am Boden, ${dist}` : 'braucht Hilfe'}`,
    waveStart: (w) => `Welle ${w}`, ofTotal: (total) => `von ${total}`, finalWave: 'Letzte Welle', waveCleared: 'Welle geschafft',
    santa: 'Santa kommt', santaHint: 'Seine Bomben treffen nur Monster',
  },
  goals: {
    beacons: (count) => `Entzünde ${count} Leuchtfeuer`, cells: (count) => `Trage ${count} Zellen zum Dock`,
    signs: 'Betritt die Zeichen in der Reihenfolge, in der sie aufleuchten', plates: (count) => `Drücke alle ${count} Platten gleichzeitig`, carryStone: 'Bring ihn auf eine Platte', wrong: 'Falsches Zeichen', watch: 'Achte noch einmal auf die Reihenfolge',
    light: (count) => `Lenke das Licht über alle ${count} Spiegel zum Tor`, turnMirror: 'Steh hier, um den Spiegel zu drehen', shut: 'Das Tor bleibt zu', darkMirror: 'Das Licht muss jeden Spiegel berühren',
    shipHere: 'Dein Schiff ist da', shipRun: 'Lauf hin, bevor die Kisten weg sind', horde: 'Es werden immer mehr', hordeMost: 'Der ganze Planet kommt', shipGo: 'Schnell zum Schiff', carry: 'Bring sie zum Dock', throwIt: 'werfen', stand: 'Stell dich in den Kreis', poor: 'Reicht nicht',
    altar: { blood: 'Blutaltar', duel: 'Duellaltar', greed: 'Gieraltar', trade: 'Tauschaltar' },
    offer: {
      blood: (hp) => `Kostet ${hp} Leben, gibt eine Kiste`, duel: (elites) => `${elites} Elitegegner greifen an, jeder mit Kiste`,
      greed: (crowd) => `${crowd} mehr Gegner, dafür eine Karte mehr nach der Welle`, trade: (scrap) => `Kostet ${scrap} Schrott, gibt eine Kiste`,
    },
  },
  reward: {
    again: 'Danach darfst du noch eine Karte wählen.',
    pick: 'Wähle eine Karte', cleared: (w) => `Welle ${w} geschafft`, clearedOf: (w, total) => `Welle ${w} von ${total} geschafft.`, nothing: 'Diesmal gibt es nichts zu wählen.',
    ready: 'Bereit', waiting: 'Die anderen wählen noch.',
    full: 'Alle drei Plätze sind voll', replace: (w: WeaponId) => `Neue Waffe: ${weapons[w].name}. Welche soll sie ersetzen? Die alte ist dann für immer weg.`, toCards: 'Zurück zu den Karten',
    reroll: 'Neue Karten', skip: 'Überspringen', next: 'Weiter',
    of: (now, max) => `${now} von ${max}`, levelUp: (from, to) => `Stufe ${from} → ${to}`, newGun: 'Neue Waffe',
    change: (from, to) => `${from} → ${to}`, rate: 'Schüsse pro Sekunde', range: 'Reichweite',
  },
  inventory: {
    wearing: 'Angelegt', weapons: 'Waffen', upgrades: 'Upgrades', stats: 'Werte', bag: (now, max) => `Tasche ${now}/${max}`,
    empty: 'Leer', freeSlot: 'Freier Platz', gunsDrop: 'Waffen gibt es nach Wellen', gearDrops: 'Elitegegner, Bosse und Kisten bringen Ausrüstung.', noUpgrades: 'Nach jeder Welle wählst du eins.',
    insteadOf: (item) => `Statt: ${item}`, same: 'Gleiche Werte', loses: (effect) => `Fällt weg: ${effect}`,
    beforeBonuses: 'Schaden ohne Boni', perSecond: 'Schüsse pro Sekunde', range: 'Reichweite',
    clickOff: 'Klick: ablegen', padOff: 'A: ablegen', clickSwap: 'Klick: tauschen, X: verschrotten', padSwap: 'A: tauschen, X: verschrotten', clickWear: 'Klick: anlegen, X: verschrotten', padWear: 'A: anlegen, X: verschrotten',
    mouseNote: 'Klick: anlegen. X oder Rechtsklick: verschrotten.', padNote: 'A: anlegen, X: verschrotten.', touchNote: 'Tipp einen Gegenstand an, um ihn zu vergleichen.',
    takeOff: 'Ablegen', use: 'Nehmen', swap: 'Tauschen', equip: 'Anlegen', scrap: 'Verschrotten', reallyScrap: 'Wirklich?', scrapItem: (item) => `Verschrotten: ${item}`,
    bagFull: 'Die Tasche ist voll. Verschrotte erst etwas.', confirmScrap: (item) => `Verschrotten: ${item}? Drück noch einmal.`, scrapped: (item, scrap) => `${item}: ${scrap} Schrott bekommen.`,
    chip: (name, stacks) => `${name}, ${stacks} genommen`,
  },
  results: {
    menu: 'Hauptmenü', again: 'Noch mal spielen', retry: 'Noch mal', soFar: 'Dieser Lauf bisher',
    time: 'Zeit', waves: 'Wellen geschafft', dealt: 'Schaden verursacht', damageTaken: 'Schaden erlitten', scrap: 'Schrott gefunden', downs: 'Am Boden', revives: 'Aufgeholfen',
    cleared: (p) => `${planets[p].name} geschafft`, clearedLine: (b) => `${theBoss[b]} ist besiegt. Dein Anzug ist repariert, und deine Ausrüstung kommt mit.`,
    flyTo: (p) => `Weiter nach ${planets[p].name}`, next: (p) => `Nächster Planet: ${planets[p].name}`,
    nextFacts: (w, b, strength) => `${waves(w)}. Boss: ${enemy[b]}. Stärke der Gegner ×${strength}.`,
    won: 'Alle Planeten geschafft', wonLine: (b) => `${theBoss[b]} war der letzte Boss. Im System ist es still.`,
    wonHoliday: 'Das Fest ist gerettet', wonHolidayLine: (b) => `${theBoss[b]} ist besiegt, und die Geschenke sind wieder unterwegs. Frohes neues Jahr!`,
    died: 'Du bist gestorben', diedTeam: 'Alle sind am Boden',
    diedToBoss: (b, p, team) => `${theBoss[b]} hat ${team ? 'euch alle' : 'dich'} auf ${planets[p].name} erwischt.`,
    diedToWave: (w, total, p, team) => `Welle ${w} von ${total} auf ${planets[p].name} hat ${team ? 'euch alle' : 'dich'} erwischt.`,
  },
};
