import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import type { Texts } from './en';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('fr');
const SCALES = 'Ton bonus de dégâts s’applique.';
/** Of a weapon or an upgrade, both are feminine. */
const rarity: Record<Rarity, string> = { common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' };
const slot: Record<GearSlot, string> = { helmet: 'Casque', suit: 'Combinaison', boots: 'Bottes', core: 'Noyau' };
const kindOf: Record<Rarity, Record<GearSlot, string>> = {
  common: { helmet: 'Casque commun', suit: 'Combinaison commune', boots: 'Bottes communes', core: 'Noyau commun' },
  rare: { helmet: 'Casque rare', suit: 'Combinaison rare', boots: 'Bottes rares', core: 'Noyau rare' },
  epic: { helmet: 'Casque épique', suit: 'Combinaison épique', boots: 'Bottes épiques', core: 'Noyau épique' },
  legendary: { helmet: 'Casque légendaire', suit: 'Combinaison légendaire', boots: 'Bottes légendaires', core: 'Noyau légendaire' },
};
const enemy: Record<EnemyId, string> = {
  grub: 'Larve', spitter: 'Cracheur', hopper: 'Sauteur', brute: 'Brute', dasher: 'Fonceur', bomber: 'Dynamiteur',
  shielder: 'Porte-bouclier', burrower: 'Fouisseur', broodmother: 'Mère pondeuse', floater: 'Planeur',
  boss_hive: 'Matriarche de la Ruche', boss_magma: 'Colosse de Magma', boss_frost: 'Wyrm de Givre',
  goblin: 'Gobelin de Noël', snowman: 'Bonhomme de neige', present: 'Cadeau piégé', yulecat: 'Chat de Yule', wraith: 'Spectre de givre', krampus: 'Krampus', icegolem: 'Golem de glace',
  boss_humbug: 'Baron Balivernes',
  mask: 'Masque du temple', sentinel: 'Sentinelle de pierre', totem: 'Totem', boss_titan: 'Titan du Temple',
  rat: 'Rat des cryptes', archer: 'Arbalétrier mort', gargoyle: 'Gargouille', knight: 'Chevalier noir', boss_king: 'Roi maudit',
};
/** For the start of a sentence. */
const theBoss: Record<BossId, string> = { boss_hive: 'La Matriarche de la Ruche', boss_magma: 'Le Colosse de Magma', boss_frost: 'Le Wyrm de Givre', boss_humbug: 'Le Baron Balivernes', boss_titan: 'Le Titan du Temple', boss_king: 'Le Roi maudit' };
const planets: PlanetTexts = {
  mossara: { name: 'Mossara', tagline: 'La jungle qui respire', about: 'Des champignons lumineux, une brume tiède et une ruche qui t’a repéré.' },
  ruinara: { name: 'Ruinara', tagline: 'Le temple englouti', about: 'La jungle a repris cette cité. Certaines statues ne font que dormir.' },
  cindral: { name: 'Cindral', tagline: 'La fournaise fendue', about: 'Du basalte noir sur un noyau en fusion. Regarde où tu marches.' },
  glacius: { name: 'Glacius', tagline: 'L’éclat silencieux', about: 'Du cristal et une lumière morte. La glace est fine, et quelque chose nage dessous.' },
  arkholm: { name: 'Arkholm', tagline: 'Le dernier château', about: 'Le roi a volé la lumière et fermé les portes. Ses gardes ne dorment jamais, car ils sont morts.' },
  yulheim: { name: 'Yulheim', tagline: 'La plus longue nuit', about: 'Quelqu’un a volé les cadeaux. Le Père Noël envoie ses meilleurs elfes. Attention au chocolat chaud.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Blaster stellaire', about: () => 'Des tirs de plasma fiables. Précis, régulier, il ne te lâche jamais.' },
  scatter: { name: 'Gueule à mitraille', about: () => 'Une large salve de plombs qui repousse l’essaim. Mortelle de près.' },
  pulse: { name: 'Lance-aiguilles', about: () => 'Un flot d’aiguilles minuscules. Très rapide, un peu imprécis.' },
  rail: { name: 'Lance magnétique', about: () => 'Lente et lourde. Le rayon est instantané et traverse tous les ennemis alignés.' },
  arc: { name: 'Bobine à arc', about: ({ weapons: { arc } }) => `L’éclair trouve sa cible tout seul, puis saute sur ${arc.jumps} autres, par-dessus tout abri. ${arc.shock} de chances d’électrocuter.` },
  launcher: { name: 'Tube à boum', about: ({ weapons: { launcher } }) => `Des roquettes qui explosent dans un rayon de ${launcher.radius} m, à l’impact ou en fin de vol.` },
  flamer: { name: 'Crachat de dragon', about: () => 'Un cône de feu court qui traverse tout et met le feu.' },
  disc: { name: 'Disque boomerang', about: () => 'Tranche les ennemis à l’aller, puis encore une fois en revenant vers toi.' },
  snowball: { name: 'Lance-boules de neige', about: ({ weapons: { snowball } }) => `Forme et tire des boules de neige. ${snowball.chill} d’entre elles refroidissent : l’ennemi ralentit, et gèle après assez de coups.` },
  icicle: { name: 'Arc à glaçons', about: ({ weapons: { icicle } }) => `Longs, pointus et rapides. Chaque glaçon traverse ${icicle.pierce} ennemis et se plante dans le suivant.` },
  cane: { name: 'Sucre d’orge', about: () => 'Deux cannes partent en fourche, tranchent la foule et reviennent vers toi.' },
  gift: { name: 'Mortier à cadeaux', about: ({ weapons: { gift } }) => `Lance un cadeau par-dessus tous les obstacles. Il tombe sur la cible et explose dans un rayon de ${gift.radius} m.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Cellules surchargées' },
  cycler: { name: 'Culasse rapide', about: () => 'Les armes refroidissent et se rechargent aussi plus vite.' },
  hide: { name: 'Peau épaisse' },
  knit: { name: 'Lente guérison' },
  plating: { name: 'Tenue blindée' },
  boots: { name: 'Pas léger' },
  optics: { name: 'Optique fine' },
  springs: { name: 'Ressorts tendus' },
  tractor: { name: 'Champ tracteur' },
  scavenger: { name: 'Ferrailleur' },
  barrels: { name: 'Canons brûlants' },
  luck: { name: 'Bonne étoile', about: () => 'De meilleures raretés pour les cartes et l’équipement.' },
  edge: { name: 'Tranchant' },
  burst: { name: 'Large explosion', about: ({ upgrades: { burst } }) => `Agit sur ${join(burst.weapons, 'et')}, et sur la portée des explosions et auras des améliorations et de l’équipement.` },
  drill: { name: 'Pointes foreuses', about: ({ upgrades: { drill } }) => `Les tirs traversent 1 ennemi de plus. ${drill.arc ? 'La Bobine à arc fait un saut de plus à la place. ' : ''}Traversent déjà tout : ${join(drill.endless, 'et')}.` },
  leech: { name: 'Bobine sangsue', about: ({ upgrades: { leech } }) => `Au plus ${leech.cap} points de vie par seconde.` },
  incendiary: { name: 'Pointes incendiaires', about: ({ upgrades: { incendiary: u } }) => `Les tirs ont ${u.chance} de chances d’enflammer les ennemis. Chaque exemplaire ajoute ${u.chance}.` },
  shockwave: { name: 'Ruée sonique', about: ({ upgrades: { shockwave: u } }) => `À la fin d’une ruée, tout dans un rayon de ${u.radius} m subit ${u.damage} dégâts et se fait repousser. Chaque exemplaire ajoute ${u.damage}. ${SCALES}` },
  thorns: { name: 'Blindage rancunier', about: ({ upgrades: { thorns: u } }) => `Quand un ennemi te touche, tout dans un rayon de ${u.radius} m subit ${u.damage} dégâts. Chaque exemplaire ajoute ${u.damage}. ${SCALES}` },
  streak: { name: 'Fièvre du sang', about: ({ upgrades: { streak: u } }) => `Chaque ennemi tué donne ${u.perKill} de vitesse et de cadence pendant ${u.time} s, jusqu’à ${u.kills} fois. Chaque exemplaire ajoute ${u.perKill} par ennemi.` },
  homing: { name: 'Puces chercheuses', about: ({ upgrades: { homing } }) => `Les tirs tournent vers l’ennemi le plus proche. Le deuxième exemplaire double la vitesse de virage. Sans effet sur ${join(homing.not, 'et')}.` },
  split: { name: 'Chambre divisée', about: ({ upgrades: { split: u } }) => `Tous les projectiles d’un tir font ensemble ${u.bonus} de dégâts de base en plus.${u.arc ? ' La Bobine à arc reçoit les dégâts sans le projectile.' : ''}` },
  volatile: { name: 'Munitions instables', about: ({ upgrades: { volatile: u } }) => `Un tir sur ${u.every} explose dans un rayon de ${u.radius} m avec les dégâts du tir. Chaque exemplaire demande 1 tir de moins. ${u.rockets ? 'Les roquettes' : 'Les cadeaux'} gagnent ce rayon à la place.` },
  drone: { name: 'Drone orbital', about: ({ upgrades: { drone: u } }) => `Un drone tourne autour de toi et tire sur l’ennemi le plus proche à ${u.range} m : ${u.damage} dégâts toutes les ${u.period} s. Chaque exemplaire ajoute un drone. ${SCALES}` },
  wildfire: { name: 'Feu de forêt', about: ({ upgrades: { wildfire: u } }) => `Un ennemi en feu éclate en mourant : ${u.damage} dégâts dans un rayon de ${u.radius} m, et le feu se propage. Le deuxième exemplaire double les dégâts. ${SCALES}` },
  chill: { name: 'Champ de froid', about: ({ upgrades: { chill: u } }) => `Les ennemis dans un rayon de ${u.radius} m sont ralentis et subissent ${u.dps} dégâts par seconde. Après ${u.after} s à l’intérieur, ils gèlent pendant ${u.frozen} s, sauf les boss. Chaque exemplaire ajoute ${u.dps} dégâts et ${u.perStack} m. ${SCALES}` },
  execute: { name: 'Dernier avis', about: ({ upgrades: { execute: u } }) => `Tes coups achèvent les ennemis sous ${u.below} de vie. Pas les boss. Avec le deuxième exemplaire, sous ${u.below2}.` },
  storm: { name: 'Critiques d’orage', about: ({ upgrades: { storm: u } }) => `Les coups critiques lancent des éclairs sur ${u.targets} ennemis dans un rayon de ${u.radius} m, à ${u.share} du coup. Chaque exemplaire ajoute une cible.` },
  glass: { name: 'Cœur de verre' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Chaque ferraille ramassée donne ${g.perScrap} de cadence pendant ${g.time} s, jusqu’à ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `Moins tu as de vie, plus tu frappes fort : jusqu’à ${g.max} de dégâts en plus.`,
  second_wind: ({ gear: { second_wind: g } }) => `Une fois par vague, un coup mortel te laisse ${g.hp} de vie et te rend invulnérable ${g.immune} s.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `Quand un ennemi te touche, tout dans un rayon de ${g.radius} m subit ${g.damage} dégâts et ralentit pendant ${g.slow} s. Recharge : ${g.cooldown} s. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `Tu laisses une traînée de feu pendant ${g.time} s : ${g.dps} dégâts par seconde. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Chaque ennemi tué retire ${g.refund} s à la recharge de la ruée.`,
  nova: ({ gear: { nova: g } }) => `Toutes les ${g.period} s, une impulsion fait ${g.damage} dégâts aux ennemis dans un rayon de ${g.radius} m. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Changer d’arme donne ${g.damage} de dégâts en plus pendant ${g.time} s.`,
};
const stats: StatTexts = {
  maxHp: 'Vie max.', regen: 'Régénération', armor: 'Armure', moveSpeed: 'Vitesse', dashCooldown: 'Recharge de ruée', damage: 'Dégâts', fireRate: 'Cadence',
  critChance: 'Chances de critique', critDamage: 'Dégâts critiques', projectileCount: 'Tirs en plus', pierce: 'Perforation', projectileSpeed: 'Vitesse des tirs', area: 'Rayon d’explosion',
  lifesteal: 'Vol de vie', pickupRadius: 'Rayon de collecte', scrapGain: 'Gain de ferraille', luck: 'Chance',
};
const bonus: StatTexts = {
  maxHp: 'de vie max.', regen: 'de vie par seconde', armor: 'de réduction des dégâts', moveSpeed: 'de vitesse', dashCooldown: 'de recharge de ruée', damage: 'de dégâts', fireRate: 'de cadence',
  critChance: 'de chances de critique', critDamage: 'de dégâts critiques', projectileCount: 'projectile', pierce: 'de perforation', projectileSpeed: 'de vitesse des tirs', area: 'de rayon d’explosion',
  lifesteal: 'des dégâts infligés reviennent en vie', pickupRadius: 'de rayon de collecte', scrapGain: 'de ferraille', luck: 'de chance',
};
const waves = (w: number) => `${w} ${n(w, 'vague', 'vagues')}`;

export const fr: Texts = {
  decimal: ',',
  units: { perSecond: '/s', speed: ' m/s', metres: ' m', seconds: ' s' },
  inline: (label) => label.toLowerCase(),
  rarity, slot, enemy, planets, weapons, upgrades,
  feed: {
    heat: { name: 'Tirs avant surchauffe', about: 'Laisse-la refroidir avant : après une surchauffe, c’est plus long.' },
    clip: { name: 'Chargeur', about: 'Il se recharge une fois vide. En main ou dans le dos.' },
    charge: { name: 'Charges', about: 'Elles reviennent toutes seules.' },
  },
  gear: {
    name: gearNames({
      adjectiveLast: true,
      nouns: {
        visor: ['f', 'Visière'], dome: ['m', 'Dôme'], fishbowl: ['m', 'Bocal'], crown: ['f', 'Couronne'],
        suit: ['f', 'Combinaison'], carapace: ['f', 'Carapace'], shell: ['f', 'Coque'], harness: ['m', 'Harnais'],
        boots: ['pl', 'Bottes'], treads: ['pl', 'Semelles'], stompers: ['pl', 'Godasses'], skippers: ['pl', 'Sauteuses'],
        core: ['m', 'Noyau'], reactor: ['m', 'Réacteur'], cell: ['f', 'Cellule'], heart: ['m', 'Cœur'],
      },
      // every plural noun above is feminine
      prefixes: {
        worn: ['usé', 'usée', '', 'usées'], patched: ['rapiécé', 'rapiécée', '', 'rapiécées'], dented: ['cabossé', 'cabossée', '', 'cabossées'],
        issue: 'de série', spare: 'de rechange',
        tuned: ['réglé', 'réglée', '', 'réglées'], polished: ['poli', 'polie', '', 'polies'],
        scout: 'd’éclaireur', reinforced: ['renforcé', 'renforcée', '', 'renforcées'], charged: ['chargé', 'chargée', '', 'chargées'],
        void: ['abyssal', 'abyssale', '', 'abyssales'], prism: ['prismatique', 'prismatique', '', 'prismatiques'], gravity: ['gravitationnel', 'gravitationnelle', '', 'gravitationnelles'],
        phantom: ['fantôme', 'fantôme', '', 'fantômes'], comet: 'comète',
        singularity: ['singulier', 'singulière', '', 'singulières'], starborn: ['stellaire', 'stellaire', '', 'stellaires'],
        eclipse: ['éclipsé', 'éclipsée', '', 'éclipsées'], supernova: 'supernova', eternal: ['éternel', 'éternelle', '', 'éternelles'],
      },
      effects: {
        scrap_rush: 'de la pie', berserk: 'de la fureur', second_wind: 'du second souffle', frost_shell: 'de la glace noire',
        ember_trail: 'des braises', phase_soles: 'du clin d’œil', nova: 'de la nova', quickdraw: 'de la main vive',
      },
    }),
    kind: (r, s) => kindOf[r][s],
    effects: gearEffects,
  },
  stats, bonus,

  ui: {
    on: 'Oui', off: 'Non', back: 'Retour', close: 'Fermer', done: 'OK', settings: 'Réglages', controls: 'Commandes', inventory: 'Inventaire', pause: 'Pause', dash: 'Ruée',
    fullscreen: 'Plein écran', coop: 'Coop', kills: 'Ennemis tués', damage: 'Dégâts',
    level: (lv) => `Niv. ${lv}`,
    taken: (now, max) => `${now} sur ${max}`,
    gun: (r, lv) => `${rarity[r]}, niveau ${lv}`,
    upgrade: (r, now, max) => `${rarity[r]}, ${now} sur ${max}`,
    player: (i) => `Joueur ${i}`,
    noPad: 'Pas de manette. Appuie sur un bouton.',
  },
  menu: {
    play: 'Jouer', locked: 'Verrouillé', holidayUntil: 'Jusqu’au 1er mars', waves,
    clearFirst: (p: PlanetId) => `D’abord ${planets[p].name}`,
    facts: (boss: BossId, strength) => `Boss : ${enemy[boss]}. Force des ennemis ×${strength}.`,
  },
  settings: {
    language: 'Langue', sound: 'Son', combat: 'Combat', picture: 'Image',
    master: 'Volume général', sfx: 'Effets', music: 'Musique',
    autoFire: 'Tir automatique', autoFireHint: 'Tire sans maintenir le bouton', autoAim: 'Visée automatique', autoAimHint: 'Vise l’ennemi le plus proche, pas la souris',
    damageNumbers: 'Chiffres de dégâts', vibration: 'Vibrations', vibrationHint: 'De la manette et du téléphone',
    quality: 'Qualité', qualityHint: 'Baisse-la si le jeu saccade', low: 'Basse', medium: 'Moyenne', high: 'Haute',
    cameraZoom: 'Distance de la caméra', screenShake: 'Secousses de l’écran', showFps: 'Compteur de FPS',
    fullscreenHint: 'F l’active et le coupe à tout moment', fullscreenRefused: 'Le navigateur veut un clic ou la touche F',
    reset: 'Réinitialiser',
  },
  controls: {
    mouse: 'Clavier', mouseNote: 'Les flèches et Entrée marchent aussi dans les menus.',
    gamepad: 'Manette', gamepadNote: 'Toute manette de type Xbox. Appuie sur un bouton pour la réveiller.',
    touch: 'Tactile', touchNote: 'Les sticks apparaissent là où tu poses les pouces.',
    move: 'Bouger', aim: 'Viser', fire: 'Tirer', dash: 'Ruée à travers le danger', switchGun: 'Changer d’arme', reload: 'Recharger plus tôt', tapAgain: 'Touche l’arme en main', gear: 'Équipement et stats', debug: 'Panneau de débogage',
    nextGun: 'Arme suivante ou précédente', menus: 'Choisir et revenir dans les menus', reroll: 'Autres cartes, recycler l’équipement',
    aimFire: 'Viser et tirer', nearest: 'Viser l’ennemi le plus proche',
    mouseMove: 'Bouger', holdLeft: 'Maintenir le gauche', wheel: 'Molette', leftThumb: 'Pouce gauche', rightThumb: 'Pouce droit', thumbOff: 'Pouce droit levé', bigButton: 'Gros bouton', tapGun: 'Touche une arme', topRight: 'En haut à droite',
  },
  pause: {
    title: 'Pause', resume: 'Reprendre', restart: 'Recommencer', quit: 'Quitter vers le menu', loseRun: 'Perdre la partie ?', debug: 'Panneau de débogage',
    where: (p, wave, total) => `${planets[p].name}, vague ${wave} sur ${total}`,
    run: (time, kills) => `${time} de jeu, ennemis tués : ${kills}`,
    padLost: 'a perdu sa manette. Appuie sur un bouton de celle-ci ou d’une autre.',
  },
  lobby: {
    start: 'Commencer', rules: 'De deux à quatre joueurs sur un écran. À deux, l’un peut prendre le clavier et la souris.', needTwo: 'Il faut au moins deux joueurs pour la coop.',
    keyboard: 'Clavier et souris', gamepad: 'Manette', leave: 'Partir', or: 'ou', toJoin: 'pour rejoindre',
    landing: (p) => `Atterrissage sur ${planets[p].name}.`,
    padGone: 'Une manette a été débranchée.', padUnknown: 'Le navigateur ne connaît pas les boutons de cette manette. Essaie un autre navigateur ou une manette de type Xbox.',
    full: 'Les quatre places sont prises.', keyboardForTwo: 'Le clavier ne marche que pour une partie à deux.',
    keyboardOut: 'À trois ou quatre, il faut une manette chacun. Retire d’abord le clavier : appuie sur Échap.',
  },
  hud: {
    wave: (w, total) => `Vague ${w}/${total}`,
    putOn: 'déjà sur toi', blocked: 'Bloqué', isDown: 'À terre', youAreDown: 'Tu es à terre', helpComes: 'Un coéquipier à côté de toi te relève.',
    mate: (i, down, dist) => `J${i} ${!down ? dist : dist ? `à terre, ${dist}` : 'a besoin d’aide'}`,
    waveStart: (w) => `Vague ${w}`, ofTotal: (total) => `sur ${total}`, finalWave: 'Dernière vague', waveCleared: 'Vague terminée',
    santa: 'Le Père Noël arrive', santaHint: 'Ses bombes ne blessent que les monstres',
  },
  goals: {
    beacons: (count) => `Allume ${count} balises`, cells: (count) => `Porte ${count} cellules au quai`,
    signs: 'Marche sur les signes dans l’ordre où ils brillent', plates: (count) => `Enfonce les ${count} dalles en même temps`, carryStone: 'Apporte-la sur une dalle', wrong: 'Mauvais signe', watch: 'Regarde encore l’ordre',
    light: (count) => `Guide la lumière par les ${count} miroirs jusqu’à la porte`, turnMirror: 'Reste ici pour tourner le miroir', shut: 'La porte reste fermée', darkMirror: 'La lumière doit toucher chaque miroir',
    shipHere: 'Ton vaisseau est là', shipRun: 'Cours avant que les coffres ne tombent', horde: 'Ils sont de plus en plus nombreux', hordeMost: 'Toute la planète arrive', shipGo: 'Vite, au vaisseau', carry: 'Apporte-la au quai', throwIt: 'lancer', stand: 'Place-toi dans le cercle', poor: 'Pas assez',
    altar: { blood: 'Autel du sang', duel: 'Autel du duel', greed: 'Autel de l’avidité', trade: 'Autel du troc' },
    offer: {
      blood: (hp) => `Coûte ${hp} points de vie, donne un coffre`, duel: (elites) => `${elites} élites attaquent, chacune avec un coffre`,
      greed: (crowd) => `${crowd} d’ennemis en plus, et une carte de plus après la vague`, trade: (scrap) => `Coûte ${scrap} de ferraille, donne un coffre`,
    },
  },
  reward: {
    again: 'Tu choisiras encore une carte après celle-ci.',
    pick: 'Choisis une carte', cleared: (w) => `Vague ${w} terminée`, clearedOf: (w, total) => `Vague ${w} sur ${total} terminée.`, nothing: 'Rien à choisir cette fois.',
    ready: 'Prêt', waiting: 'Les autres choisissent encore.',
    full: 'Les trois emplacements sont pleins', replace: (w: WeaponId) => `Nouvelle arme : ${weapons[w].name}. Laquelle remplace-t-elle ? L’ancienne est perdue pour de bon.`, toCards: 'Retour aux cartes',
    reroll: 'Autres cartes', skip: 'Passer', next: 'Continuer',
    of: (now, max) => `${now} sur ${max}`, levelUp: (from, to) => `Niveau ${from} → ${to}`, newGun: 'Nouvelle arme',
    change: (from, to) => `${from} → ${to}`, rate: 'Tirs par seconde', range: 'Portée',
  },
  inventory: {
    wearing: 'Porté', weapons: 'Armes', upgrades: 'Améliorations', stats: 'Stats', bag: (now, max) => `Sac ${now}/${max}`,
    empty: 'Vide', freeSlot: 'Emplacement libre', gunsDrop: 'Les armes arrivent après les vagues', gearDrops: 'Élites, boss et coffres donnent de l’équipement.', noUpgrades: 'Tu en choisis une après chaque vague.',
    insteadOf: (item) => `À la place de : ${item}`, same: 'Mêmes stats', loses: (effect) => `Perdu : ${effect}`,
    beforeBonuses: 'dégâts sans bonus', perSecond: 'tirs par seconde', range: 'de portée',
    clickOff: 'Clic : enlever', padOff: 'A : enlever', clickSwap: 'Clic : échanger, X : recycler', padSwap: 'A : échanger, X : recycler', clickWear: 'Clic : mettre, X : recycler', padWear: 'A : mettre, X : recycler',
    mouseNote: 'Clic : mettre. X ou clic droit : recycler.', padNote: 'A : mettre, X : recycler.', touchNote: 'Touche un objet pour le comparer.',
    takeOff: 'Enlever', use: 'Prendre', swap: 'Échanger', equip: 'Mettre', scrap: 'Recycler', reallyScrap: 'Vraiment ?', scrapItem: (item) => `Recycler : ${item}`,
    bagFull: 'Le sac est plein. Recycle d’abord quelque chose.', confirmScrap: (item) => `Recycler ${item} ? Appuie encore une fois.`, scrapped: (item, scrap) => `${item} : ${scrap} de ferraille.`,
    chip: (name, stacks) => `${name}, ${stacks} pris`,
  },
  results: {
    menu: 'Menu principal', again: 'Rejouer', retry: 'Réessayer', soFar: 'La partie jusqu’ici',
    time: 'Temps', waves: 'Vagues terminées', dealt: 'Dégâts infligés', damageTaken: 'Dégâts subis', scrap: 'Ferraille trouvée', downs: 'À terre', revives: 'Relevés',
    cleared: (p) => `${planets[p].name} : victoire`, clearedLine: (b) => `${theBoss[b]} est à terre. Ta combinaison est réparée et ton équipement te suit.`,
    flyTo: (p) => `Partir pour ${planets[p].name}`, next: (p) => `Ensuite : ${planets[p].name}`,
    nextFacts: (w, b, strength) => `${waves(w)}. Boss : ${enemy[b]}. Force des ennemis ×${strength}.`,
    won: 'Toutes les planètes sont libres', wonLine: (b) => `${theBoss[b]} était le dernier boss. Le système est calme.`,
    wonHoliday: 'Les fêtes sont sauvées', wonHolidayLine: (b) => `${theBoss[b]} est à terre et les cadeaux repartent. Bonne année !`,
    died: 'Tu es mort', diedTeam: 'Toute l’équipe est à terre',
    diedToBoss: (b, p, team) => `${theBoss[b]} ${team ? 'vous a tous eus' : 't’a eu'} sur ${planets[p].name}.`,
    diedToWave: (w, total, p, team) => `La vague ${w} sur ${total} ${team ? 'vous a tous eus' : 't’a eu'} sur ${planets[p].name}.`,
  },
};
