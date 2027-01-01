import type { BossId, EnemyId, GearSlot, PlanetId, Rarity, WeaponId } from '../core/types';
import type { Texts } from './en';
import { gearNames, join, plurals, type GearEffectTexts, type PlanetTexts, type StatTexts, type UpgradeTexts, type WeaponTexts } from './text';

const n = plurals('es');
const SCALES = 'Se aplica tu bonus de daño.';
/** Of a weapon or an upgrade, both are feminine. */
const rarity: Record<Rarity, string> = { common: 'Común', rare: 'Rara', epic: 'Épica', legendary: 'Legendaria' };
const slot: Record<GearSlot, string> = { helmet: 'Casco', suit: 'Traje', boots: 'Botas', core: 'Núcleo' };
const masculine: Record<Rarity, string> = { common: 'común', rare: 'raro', epic: 'épico', legendary: 'legendario' };
const bootsKind: Record<Rarity, string> = { common: 'Botas comunes', rare: 'Botas raras', epic: 'Botas épicas', legendary: 'Botas legendarias' };
const enemy: Record<EnemyId, string> = {
  grub: 'Larva', spitter: 'Escupidor', hopper: 'Saltador', brute: 'Bruto', dasher: 'Embestidor', bomber: 'Detonador',
  shielder: 'Escudero', burrower: 'Excavador', broodmother: 'Madre nodriza', floater: 'Levitador',
  boss_hive: 'Matriarca de la Colmena', boss_magma: 'Coloso de Magma', boss_frost: 'Sierpe de Hielo',
  goblin: 'Goblin navideño', snowman: 'Muñeco de nieve', present: 'Regalo bomba', yulecat: 'Gato de Yule', wraith: 'Espectro helado', krampus: 'Krampus', icegolem: 'Gólem de hielo',
  boss_humbug: 'Barón Paparruchas',
  mask: 'Máscara del templo', sentinel: 'Centinela de piedra', totem: 'Tótem', boss_titan: 'Titán del Templo',
  rat: 'Rata de cripta', archer: 'Ballestero muerto', gargoyle: 'Gárgola', knight: 'Caballero negro', boss_king: 'Rey Maldito',
};
/** For the start of a sentence. */
const theBoss: Record<BossId, string> = { boss_hive: 'La Matriarca de la Colmena', boss_magma: 'El Coloso de Magma', boss_frost: 'La Sierpe de Hielo', boss_humbug: 'El Barón Paparruchas', boss_titan: 'El Titán del Templo', boss_king: 'El Rey Maldito' };
const planets: PlanetTexts = {
  mossara: { name: 'Mossara', tagline: 'La jungla que respira', about: 'Hongos brillantes, niebla tibia y una colmena que ya te ha visto.' },
  ruinara: { name: 'Ruinara', tagline: 'El templo devorado', about: 'La jungla recuperó esta ciudad. Algunas estatuas solo duermen.' },
  cindral: { name: 'Cindral', tagline: 'El horno agrietado', about: 'Basalto negro sobre un núcleo fundido. Mira dónde pisas.' },
  glacius: { name: 'Glacius', tagline: 'El fragmento silencioso', about: 'Cristal y luz muerta. El hielo es fino y algo nada debajo.' },
  arkholm: { name: 'Arkholm', tagline: 'El último castillo', about: 'El rey robó la luz y cerró las puertas. Su guardia nunca duerme, porque está muerta.' },
  yulheim: { name: 'Yulheim', tagline: 'La noche más larga', about: 'Alguien robó los regalos. Santa envía a sus mejores elfos a buscarlos. Cuidado con el chocolate caliente.' },
};
const weapons: WeaponTexts = {
  blaster: { name: 'Bláster estelar', about: () => 'Descargas de plasma fiables. Preciso, constante, nunca te falla.' },
  scatter: { name: 'Fauces de metralla', about: () => 'Una ráfaga ancha de perdigones que empuja al enjambre. Mortal de cerca.' },
  pulse: { name: 'Lanzaagujas', about: () => 'Un chorro de agujas diminutas. Muy rápido, algo impreciso.' },
  rail: { name: 'Lanza de riel', about: () => 'Lenta y pesada. El rayo es instantáneo y atraviesa a todos los enemigos en línea.' },
  arc: { name: 'Bobina de arco', about: ({ weapons: { arc } }) => `El rayo busca solo un objetivo y salta a ${arc.jumps} más, por encima de cualquier cobertura. ${arc.shock} de probabilidad de electrocutar.` },
  launcher: { name: 'Tubo Bum', about: ({ weapons: { launcher } }) => `Cohetes que explotan en un radio de ${launcher.radius} m, al impactar o al final del vuelo.` },
  flamer: { name: 'Aliento de dragón', about: () => 'Un cono corto de fuego que lo atraviesa todo y lo prende.' },
  disc: { name: 'Disco bumerán', about: () => 'Corta enemigos a la ida y otra vez al volver hacia ti.' },
  snowball: { name: 'Lanzabolas de nieve', about: ({ weapons: { snowball } }) => `Hace y dispara bolas de nieve. El ${snowball.chill} enfría: el enemigo va más lento y, con bastantes impactos, se congela.` },
  icicle: { name: 'Arco de carámbanos', about: ({ weapons: { icicle } }) => `Largos, afilados y rápidos. Cada carámbano atraviesa a ${icicle.pierce} enemigos y se clava en el siguiente.` },
  cane: { name: 'Bastón de caramelo', about: () => 'Dos bastones salen en horquilla, cortan a la multitud y vuelven a ti.' },
  gift: { name: 'Mortero de regalos', about: ({ weapons: { gift } }) => `Lanza un regalo por encima de cualquier obstáculo. Cae sobre el objetivo y explota en un radio de ${gift.radius} m.` },
};
const upgrades: UpgradeTexts = {
  overcharge: { name: 'Celdas sobrecargadas' },
  cycler: { name: 'Cerrojo rápido', about: () => 'Las armas también se enfrían y recargan más rápido.' },
  hide: { name: 'Piel gruesa' },
  knit: { name: 'Cura lenta' },
  plating: { name: 'Traje blindado' },
  boots: { name: 'Paso ligero' },
  optics: { name: 'Óptica fina' },
  springs: { name: 'Muelles tensos' },
  tractor: { name: 'Campo tractor' },
  scavenger: { name: 'Chatarrero' },
  barrels: { name: 'Cañones calientes' },
  luck: { name: 'Estrella de la suerte', about: () => 'Cartas y equipo de mejor rareza.' },
  edge: { name: 'Filo agudo' },
  burst: { name: 'Explosión amplia', about: ({ upgrades: { burst } }) => `Afecta a ${join(burst.weapons, 'y')}, y al alcance de explosiones y auras de mejoras y equipo.` },
  drill: { name: 'Puntas de taladro', about: ({ upgrades: { drill } }) => `Los disparos atraviesan a 1 enemigo más. ${drill.arc ? 'La Bobina de arco salta una vez más en su lugar. ' : ''}Ya lo atraviesan todo: ${join(drill.endless, 'y')}.` },
  leech: { name: 'Bobina sanguijuela', about: ({ upgrades: { leech } }) => `Como máximo, ${leech.cap} de vida por segundo.` },
  incendiary: { name: 'Puntas incendiarias', about: ({ upgrades: { incendiary: u } }) => `Los disparos tienen un ${u.chance} de probabilidad de prender a los enemigos. Cada copia añade un ${u.chance}.` },
  shockwave: { name: 'Impulso sónico', about: ({ upgrades: { shockwave: u } }) => `Al final de un impulso, todo en un radio de ${u.radius} m recibe ${u.damage} de daño y sale despedido. Cada copia añade ${u.damage}. ${SCALES}` },
  thorns: { name: 'Blindaje rencoroso', about: ({ upgrades: { thorns: u } }) => `Cuando un enemigo te golpea, todo en un radio de ${u.radius} m recibe ${u.damage} de daño. Cada copia añade ${u.damage}. ${SCALES}` },
  streak: { name: 'Fiebre de sangre', about: ({ upgrades: { streak: u } }) => `Cada baja da un ${u.perKill} de velocidad y cadencia durante ${u.time} s, hasta ${u.kills} bajas. Cada copia añade un ${u.perKill} por baja.` },
  homing: { name: 'Chips buscadores', about: ({ upgrades: { homing } }) => `Los disparos giran hacia el enemigo más cercano. La segunda copia duplica el giro. No funciona con ${join(homing.not, 'y')}.` },
  split: { name: 'Recámara dividida', about: ({ upgrades: { split: u } }) => `Todos los proyectiles de un disparo juntos hacen un ${u.bonus} más de daño base.${u.arc ? ' La Bobina de arco recibe el daño sin el proyectil.' : ''}` },
  volatile: { name: 'Munición volátil', about: ({ upgrades: { volatile: u } }) => `Uno de cada ${u.every} disparos explota en un radio de ${u.radius} m con el daño del disparo. Cada copia necesita 1 disparo menos. ${u.rockets ? 'Los cohetes' : 'Los regalos'} ganan ese radio en su lugar.` },
  drone: { name: 'Dron orbital', about: ({ upgrades: { drone: u } }) => `Un dron gira a tu alrededor y dispara al enemigo más cercano en ${u.range} m: ${u.damage} de daño cada ${u.period} s. Cada copia añade un dron. ${SCALES}` },
  wildfire: { name: 'Incendio', about: ({ upgrades: { wildfire: u } }) => `Un enemigo en llamas estalla al morir: ${u.damage} de daño en un radio de ${u.radius} m, y el fuego se extiende. La segunda copia duplica el daño. ${SCALES}` },
  chill: { name: 'Campo helado', about: ({ upgrades: { chill: u } }) => `Los enemigos en un radio de ${u.radius} m van más lentos y reciben ${u.dps} de daño por segundo. Tras ${u.after} s dentro se congelan ${u.frozen} s, salvo los jefes. Cada copia añade ${u.dps} de daño y ${u.perStack} m. ${SCALES}` },
  execute: { name: 'Último aviso', about: ({ upgrades: { execute: u } }) => `Tus golpes rematan a los enemigos con menos del ${u.below} de vida. Jefes no. Con la segunda copia, el ${u.below2}.` },
  storm: { name: 'Críticos de tormenta', about: ({ upgrades: { storm: u } }) => `Los críticos lanzan rayos a ${u.targets} enemigos en un radio de ${u.radius} m con el ${u.share} del golpe. Cada copia añade un objetivo.` },
  glass: { name: 'Corazón de cristal' },
};
const gearEffects: GearEffectTexts = {
  scrap_rush: ({ gear: { scrap_rush: g } }) => `Cada chatarra recogida da un ${g.perScrap} de cadencia durante ${g.time} s, hasta un ${g.max}.`,
  berserk: ({ gear: { berserk: g } }) => `Cuanta menos vida tienes, más fuerte pegas: hasta un ${g.max} más de daño.`,
  second_wind: ({ gear: { second_wind: g } }) => `Una vez por oleada, un golpe mortal te deja con un ${g.hp} de vida e inmune durante ${g.immune} s.`,
  frost_shell: ({ gear: { frost_shell: g } }) => `Cuando un enemigo te golpea, todo en un radio de ${g.radius} m recibe ${g.damage} de daño y va más lento ${g.slow} s. Recarga de ${g.cooldown} s. ${SCALES}`,
  ember_trail: ({ gear: { ember_trail: g } }) => `Dejas un rastro de fuego durante ${g.time} s: ${g.dps} de daño por segundo. ${SCALES}`,
  phase_soles: ({ gear: { phase_soles: g } }) => `Cada baja quita ${g.refund} s a la recarga del impulso.`,
  nova: ({ gear: { nova: g } }) => `Cada ${g.period} s un pulso hace ${g.damage} de daño a los enemigos en un radio de ${g.radius} m. ${SCALES}`,
  quickdraw: ({ gear: { quickdraw: g } }) => `Cambiar de arma da un ${g.damage} más de daño durante ${g.time} s.`,
};
const stats: StatTexts = {
  maxHp: 'Vida máxima', regen: 'Regeneración', armor: 'Armadura', moveSpeed: 'Velocidad', dashCooldown: 'Recarga de impulso', damage: 'Daño', fireRate: 'Cadencia',
  critChance: 'Prob. de crítico', critDamage: 'Daño crítico', projectileCount: 'Disparos extra', pierce: 'Perforación', projectileSpeed: 'Vel. de disparo', area: 'Área de explosión',
  lifesteal: 'Robo de vida', pickupRadius: 'Radio de recogida', scrapGain: 'Chatarra ganada', luck: 'Suerte',
};
const bonus: StatTexts = {
  maxHp: 'de vida máxima', regen: 'de vida por segundo', armor: 'de reducción de daño', moveSpeed: 'de velocidad', dashCooldown: 'de recarga del impulso', damage: 'de daño', fireRate: 'de cadencia',
  critChance: 'de prob. de crítico', critDamage: 'de daño crítico', projectileCount: 'proyectil', pierce: 'de perforación', projectileSpeed: 'de velocidad de los disparos', area: 'de área',
  lifesteal: 'del daño hecho vuelve como vida', pickupRadius: 'de radio de recogida', scrapGain: 'de chatarra', luck: 'de suerte',
};
const waves = (w: number) => `${w} ${n(w, 'oleada', 'oleadas')}`;

export const es: Texts = {
  decimal: ',',
  units: { perSecond: '/s', speed: ' m/s', metres: ' m', seconds: ' s' },
  inline: (label) => label.toLowerCase(),
  rarity, slot, enemy, planets, weapons, upgrades,
  feed: {
    heat: { name: 'Disparos hasta sobrecalentarse', about: 'Deja que se enfríe antes: si se sobrecalienta, tarda más.' },
    clip: { name: 'Cargador', about: 'Se recarga al vaciarse. En las manos o a la espalda.' },
    charge: { name: 'Cargas', about: 'Vuelven solas.' },
  },
  gear: {
    name: gearNames({
      adjectiveLast: true,
      nouns: {
        visor: ['m', 'Visor'], dome: ['f', 'Cúpula'], fishbowl: ['f', 'Pecera'], crown: ['f', 'Corona'],
        suit: ['m', 'Traje'], carapace: ['m', 'Caparazón'], shell: ['f', 'Coraza'], harness: ['m', 'Arnés'],
        boots: ['pl', 'Botas'], treads: ['pl', 'Suelas'], stompers: ['pl', 'Pisadoras'], skippers: ['pl', 'Saltadoras'],
        core: ['m', 'Núcleo'], reactor: ['m', 'Reactor'], cell: ['f', 'Celda'], heart: ['m', 'Corazón'],
      },
      // every plural noun above is feminine
      prefixes: {
        worn: ['gastado', 'gastada', '', 'gastadas'], patched: ['remendado', 'remendada', '', 'remendadas'], dented: ['abollado', 'abollada', '', 'abolladas'],
        issue: 'de serie', spare: 'de repuesto',
        tuned: ['afinado', 'afinada', '', 'afinadas'], polished: ['pulido', 'pulida', '', 'pulidas'],
        scout: ['explorador', 'exploradora', '', 'exploradoras'], reinforced: ['reforzado', 'reforzada', '', 'reforzadas'], charged: ['cargado', 'cargada', '', 'cargadas'],
        void: ['abisal', 'abisal', '', 'abisales'], prism: ['prismático', 'prismática', '', 'prismáticas'], gravity: ['gravitatorio', 'gravitatoria', '', 'gravitatorias'],
        phantom: 'fantasma', comet: 'cometa',
        singularity: ['singular', 'singular', '', 'singulares'], starborn: ['estelar', 'estelar', '', 'estelares'],
        eclipse: ['eclipsado', 'eclipsada', '', 'eclipsadas'], supernova: 'supernova', eternal: ['eterno', 'eterna', '', 'eternas'],
      },
      effects: {
        scrap_rush: 'de la urraca', berserk: 'de la furia', second_wind: 'del segundo aliento', frost_shell: 'del hielo negro',
        ember_trail: 'de las brasas', phase_soles: 'del parpadeo', nova: 'de la nova', quickdraw: 'del desenfunde',
      },
    }),
    kind: (r, s) => (s === 'boots' ? bootsKind[r] : `${slot[s]} ${masculine[r]}`),
    effects: gearEffects,
  },
  stats, bonus,

  ui: {
    on: 'Sí', off: 'No', back: 'Atrás', close: 'Cerrar', done: 'Listo', settings: 'Ajustes', controls: 'Controles', inventory: 'Inventario', pause: 'Pausa', dash: 'Impulso',
    fullscreen: 'Pantalla completa', coop: 'Cooperativo', kills: 'Bajas', damage: 'Daño',
    level: (lv) => `Nv. ${lv}`,
    taken: (now, max) => `${now} de ${max}`,
    gun: (r, lv) => `${rarity[r]}, nivel ${lv}`,
    upgrade: (r, now, max) => `${rarity[r]}, tienes ${now} de ${max}`,
    player: (i) => `Jugador ${i}`,
    noPad: 'Sin mando. Pulsa un botón en uno.',
  },
  menu: {
    play: 'Jugar', locked: 'Bloqueado', holidayUntil: 'Hasta marzo', waves,
    clearFirst: (p: PlanetId) => `Primero ${planets[p].name}`,
    facts: (boss: BossId, strength) => `Jefe: ${enemy[boss]}. Fuerza enemiga ×${strength}.`,
  },
  settings: {
    language: 'Idioma', sound: 'Sonido', combat: 'Combate', picture: 'Imagen',
    master: 'Volumen general', sfx: 'Efectos', music: 'Música',
    autoFire: 'Disparo automático', autoFireHint: 'Dispara sin mantener el botón', autoAim: 'Apuntado automático', autoAimHint: 'Apunta al enemigo más cercano, no al ratón',
    damageNumbers: 'Números de daño', vibration: 'Vibración', vibrationHint: 'Del mando y del teléfono',
    quality: 'Calidad', qualityHint: 'Bájala si el juego va a tirones', low: 'Baja', medium: 'Media', high: 'Alta',
    cameraZoom: 'Distancia de cámara', screenShake: 'Temblor de pantalla', showFps: 'Contador de FPS',
    fullscreenHint: 'F la activa y desactiva cuando quieras', fullscreenRefused: 'El navegador pide un clic o la tecla F',
    reset: 'Restablecer',
  },
  controls: {
    mouse: 'Teclado', mouseNote: 'En los menús también valen las flechas y Enter.',
    gamepad: 'Mando', gamepadNote: 'Cualquier mando tipo Xbox. Pulsa un botón para despertarlo.',
    touch: 'Táctil', touchNote: 'Los sticks aparecen donde pones los pulgares.',
    move: 'Moverse', aim: 'Apuntar', fire: 'Disparar', dash: 'Impulso a través del peligro', switchGun: 'Cambiar de arma', reload: 'Recargar antes', tapAgain: 'Toca el arma que llevas en las manos', gear: 'Equipo y estadísticas', debug: 'Panel de depuración',
    nextGun: 'Arma siguiente o anterior', menus: 'Elegir y volver en los menús', reroll: 'Otras cartas, desguazar equipo',
    aimFire: 'Apuntar y disparar', nearest: 'Apuntar al enemigo más cercano',
    mouseMove: 'Mover', holdLeft: 'Mantén el izquierdo', wheel: 'Rueda', leftThumb: 'Pulgar izquierdo', rightThumb: 'Pulgar derecho', thumbOff: 'Suelta el pulgar derecho', bigButton: 'Botón grande', tapGun: 'Toca un arma', topRight: 'Arriba a la derecha',
  },
  pause: {
    title: 'Pausa', resume: 'Seguir', restart: 'Empezar de nuevo', quit: 'Salir al menú', loseRun: '¿Perder la partida?', debug: 'Panel de depuración',
    where: (p, wave, total) => `${planets[p].name}, oleada ${wave} de ${total}`,
    run: (time, kills) => `${time} de partida, ${kills} bajas`,
    padLost: 'perdió el mando. Pulsa un botón en él o en otro.',
  },
  lobby: {
    start: 'Empezar', rules: 'De dos a cuatro jugadores en una pantalla. El teclado con el ratón vale para jugar a dobles.', needTwo: 'El cooperativo necesita al menos dos jugadores.',
    keyboard: 'Teclado y ratón', gamepad: 'Mando', leave: 'Salir', or: 'o', toJoin: 'para unirse',
    landing: (p) => `Aterrizaje en ${planets[p].name}.`,
    padGone: 'Se desconectó un mando.', padUnknown: 'El navegador no conoce los botones de este mando. Prueba otro navegador o un mando tipo Xbox.',
    full: 'Los cuatro puestos están ocupados.', keyboardForTwo: 'El teclado solo vale para una partida de dos.',
    keyboardOut: 'Con tres o cuatro jugadores cada uno necesita un mando. Saca antes el teclado: pulsa Esc.',
  },
  hud: {
    wave: (w, total) => `Oleada ${w}/${total}`,
    putOn: 'ya puesto', blocked: 'Bloqueado', isDown: 'En el suelo', youAreDown: 'Estás en el suelo', helpComes: 'Un compañero a tu lado te levanta.',
    mate: (i, down, dist) => `J${i} ${!down ? dist : dist ? `en el suelo, ${dist}` : 'necesita ayuda'}`,
    waveStart: (w) => `Oleada ${w}`, ofTotal: (total) => `de ${total}`, finalWave: 'Última oleada', waveCleared: 'Oleada superada',
    santa: 'Llega Santa', santaHint: 'Sus bombas solo dañan a los monstruos',
  },
  goals: {
    beacons: (count) => `Enciende ${count} balizas`, cells: (count) => `Lleva ${count} células al muelle`,
    signs: 'Pisa los signos en el orden en que brillan', plates: (count) => `Pisa las ${count} losas a la vez`, carryStone: 'Llévala a una losa', wrong: 'Signo equivocado', watch: 'Mira el orden otra vez',
    light: (count) => `Lleva la luz por los ${count} espejos hasta la puerta`, turnMirror: 'Quédate aquí para girar el espejo', shut: 'La puerta sigue cerrada', darkMirror: 'La luz debe tocar todos los espejos',
    shipHere: 'Tu nave ha llegado', shipRun: 'Corre antes de que se pierdan los cofres', horde: 'Vienen más', hordeMost: 'Viene todo el planeta', shipGo: 'Corre a la nave', carry: 'Llévala al muelle', throwIt: 'lanzar', stand: 'Ponte en el círculo', poor: 'No te alcanza',
    altar: { blood: 'Altar de sangre', duel: 'Altar de duelo', greed: 'Altar de codicia', trade: 'Altar de trueque' },
    offer: {
      blood: (hp) => `Cuesta ${hp} de vida, da un cofre`, duel: (elites) => `Atacan ${elites} élites, cada uno con un cofre`,
      greed: (crowd) => `${crowd} más de enemigos y una carta más tras la oleada`, trade: (scrap) => `Cuesta ${scrap} de chatarra, da un cofre`,
    },
  },
  reward: {
    again: 'Después eliges una carta más.',
    pick: 'Elige una', cleared: (w) => `Oleada ${w} superada`, clearedOf: (w, total) => `Oleada ${w} de ${total} superada.`, nothing: 'Esta vez no hay nada que elegir.',
    ready: 'Listo', waiting: 'Los demás aún están eligiendo.',
    full: 'Las tres ranuras están llenas', replace: (w: WeaponId) => `Arma nueva: ${weapons[w].name}. ¿Cuál reemplaza? La vieja se pierde para siempre.`, toCards: 'Volver a las cartas',
    reroll: 'Otras cartas', skip: 'Saltar', next: 'Continuar',
    of: (now, max) => `${now} de ${max}`, levelUp: (from, to) => `Nivel ${from} → ${to}`, newGun: 'Arma nueva',
    change: (from, to) => `${from} → ${to}`, rate: 'Disparos por segundo', range: 'Alcance',
  },
  inventory: {
    wearing: 'Puesto', weapons: 'Armas', upgrades: 'Mejoras', stats: 'Estadísticas', bag: (now, max) => `Bolsa ${now}/${max}`,
    empty: 'Vacío', freeSlot: 'Ranura libre', gunsDrop: 'Las armas llegan tras las oleadas', gearDrops: 'Élites, jefes y cofres sueltan equipo.', noUpgrades: 'Eliges una después de cada oleada.',
    insteadOf: (item) => `En lugar de: ${item}`, same: 'Mismas estadísticas', loses: (effect) => `Pierdes: ${effect}`,
    beforeBonuses: 'de daño sin bonus', perSecond: 'disparos por segundo', range: 'de alcance',
    clickOff: 'Clic: quitar', padOff: 'A: quitar', clickSwap: 'Clic: cambiar, X: desguazar', padSwap: 'A: cambiar, X: desguazar', clickWear: 'Clic: poner, X: desguazar', padWear: 'A: poner, X: desguazar',
    mouseNote: 'Clic: poner. X o clic derecho: desguazar.', padNote: 'A: poner, X: desguazar.', touchNote: 'Toca un objeto para compararlo.',
    takeOff: 'Quitar', use: 'Usar', swap: 'Cambiar', equip: 'Poner', scrap: 'Desguazar', reallyScrap: '¿Seguro?', scrapItem: (item) => `Desguazar: ${item}`,
    bagFull: 'La bolsa está llena. Desguaza algo primero.', confirmScrap: (item) => `¿Desguazar ${item}? Pulsa otra vez.`, scrapped: (item, scrap) => `${item}: ${scrap} de chatarra.`,
    chip: (name, stacks) => `${name}, tienes ${stacks}`,
  },
  results: {
    menu: 'Menú principal', again: 'Jugar otra vez', retry: 'Otra vez', soFar: 'La partida hasta ahora',
    time: 'Tiempo', waves: 'Oleadas superadas', dealt: 'Daño hecho', damageTaken: 'Daño recibido', scrap: 'Chatarra encontrada', downs: 'Caídas', revives: 'Rescates',
    cleared: (p) => `${planets[p].name}: victoria`, clearedLine: (b) => `${theBoss[b]} ha caído. Tu traje está reparado y tu equipo viene contigo.`,
    flyTo: (p) => `Volar a ${planets[p].name}`, next: (p) => `Siguiente: ${planets[p].name}`,
    nextFacts: (w, b, strength) => `${waves(w)}. Jefe: ${enemy[b]}. Fuerza enemiga ×${strength}.`,
    won: 'Todos los planetas superados', wonLine: (b) => `${theBoss[b]} era el último jefe. El sistema está en calma.`,
    wonHoliday: 'Las fiestas están a salvo', wonHolidayLine: (b) => `${theBoss[b]} ha caído y los regalos van de nuevo en camino. ¡Feliz Año Nuevo!`,
    died: 'Has muerto', diedTeam: 'Ha caído todo el equipo',
    diedToBoss: (b, p, team) => `${theBoss[b]} acabó ${team ? 'con todo el equipo' : 'contigo'} en ${planets[p].name}.`,
    diedToWave: (w, total, p, team) => `La oleada ${w} de ${total} acabó ${team ? 'con todo el equipo' : 'contigo'} en ${planets[p].name}.`,
  },
};
