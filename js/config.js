// ============================================================================
//  SPIELINHALT – diese Datei ist die einzige, die du für die Party anpassen musst.
//
//  • stations: Reihenfolge, Texte, Rätsel, Tipps, Verstecke
//  • gm.*:     Notizen nur für die Spielleitung (sieht man nur unter #/gm)
//
//  Verstecke und GPS-Punkte wurden am 6.11. vor Ort abgelaufen (GPS: Spielleitung / privat/).
// ============================================================================

export const GAME = {
  title: 'Die Prüfung des SternenClans',
  clan: 'MondClan',
  gmPin: '1204',
  // Wird beim Speichern im Browser genutzt – ändern setzt alle Spielstände zurück.
  storageKey: 'sternenclan-v1',

  // Die Anführerin/der Anführer wird von einem Erwachsenen gespielt.
  leader: { name: 'Lichtstern', title: 'Anführerin' },

  // Blauer Punkt „ihr seid ungefähr hier“ auf der Karte (aus den GPS-Punkten der Spielleitung). false = nur heiß/kalt.
  showPosition: true,

  // Rollen: Jedes Kind bekommt eine ausgedruckte Rollenkarte (print.html).
  // Die Ziffer steht NUR auf der Karte – gebraucht am Waldrand.
  // Jedes Kind bekommt eine andere Rolle (9 Rollen → bis zu 9 Kinder ohne Doppelte).
  roles: {
    // Bewusst ohne Symbole: Emojis würden mit der Pfotenschrift verwechselt
    // title = weiblich, m = männlich (je nach Eintrag in „Clan einrichten“)
    heilerin:   { title: 'Heilerin',       m: 'Heiler',       digit: 3, text: 'Du kennst die Kräuter des Waldes.' },
    jaegerin:   { title: 'Jägerin',        m: 'Jäger',        digit: 8, text: 'Du hast die schärfsten Augen und die leisesten Pfoten.' },
    kaempferin: { title: 'Kämpferin',      m: 'Kämpfer',      digit: 1, text: 'Du beschützt deinen Clan mit Mut.' },
    faehrte:    { title: 'Fährtenleserin', m: 'Fährtenleser', digit: 6, text: 'Du findest jede Spur, auch die kleinste.' },
    waechterin: { title: 'Wächterin',      m: 'Wächter',      digit: 5, text: 'Du hältst Wache, wenn alle anderen schlafen.' },
    seherin:    { title: 'Sternenseherin', m: 'Sternenseher', digit: 9, text: 'Du verstehst die Zeichen des SternenClans.' },
    kundschaft: { title: 'Kundschafterin', m: 'Kundschafter', digit: 4, text: 'Du erkundest als Erste, was hinter dem nächsten Hügel liegt.' },
    kletterin:  { title: 'Kletterin',      m: 'Kletterer',    digit: 7, text: 'Kein Baum ist dir zu hoch, kein Ast zu dünn.' },
    botin:      { title: 'Botin',          m: 'Bote',         digit: 2, text: 'Du überbringst Nachrichten schneller als der Wind.' },
  },

  // Mitspielende Kinder gibt es hier bewusst nicht (echte Namen gehören nicht ins öffentliche Repo).
  // Sie werden in der Spielleitung (#/gm → „Clan einrichten“) eingetragen und per QR aufs Tablet übertragen.

  prophecy: 'Wenn der Mond über dem Wald erwacht, wird nur ein Clan, der wie eine einzige Pfote läuft, den Mondstein finden.',

  intro: [
    'Lange Zeit hat der SternenClan geschwiegen. Doch letzte Nacht sandte er unserer Anführerin Lichtstern einen Traum.',
    'Die jungen Katzen des MondClans sollen eine Prüfung bestehen. Nur wenn sie zusammenhalten, bekommen sie heute ihren Kriegernamen.',
    'Aber Vorsicht: Ein Spion des SchattenClans hat falsche Spuren gelegt. Vertraut einander – und dem Gesetz der Krieger.',
  ],

  // Reihenfolge = Spielablauf. token = steckt in der QR-Code-URL (nicht erratbar).
  // map = Position auf der Territoriumskarte (js/territory.js), via = Wegpunkte dorthin.
  // GPS-Positionen speichert die Spielleitung.
  // digit = Krallenzeichen für das Zahlenschloss der Truhe (Reihenfolge = Code).
  stations: [
    {
      id: 'lager', token: 'lg4m', title: 'Das Lager', place: 'Zuhause',
      map: { x: 275, y: 80 },
      gm: { hide: 'Kein QR nötig – Start direkt in der App.', prep: 'Rollenkarten verteilen.' },
      story: 'Bevor ihr das Lager verlasst, prüft der SternenClan, ob ihr wisst, wie Clankatzen leben.',
      puzzle: {
        type: 'quiz',
        questions: [
          { q: 'Wie nennen Clankatzen die Menschen?', options: ['Zweibeiner', 'Langbeine', 'Riesen'], answer: 0 },
          { q: 'Wie nennen Clankatzen die Autos?', options: ['Brummer', 'Monster', 'Stinker'], answer: 1 },
          { q: 'Wo leben die verstorbenen Krieger aller Clans?', options: ['Im SchattenClan', 'Beim Mondsee', 'Im SternenClan'], answer: 2 },
          { q: 'Wie endet der Name einer Katze in der Ausbildung?', options: ['…pfote', '…stern', '…junges'], answer: 0 },
        ],
      },
      hints: ['Ihr dürft so oft raten, wie ihr wollt.', 'Katzen in der Ausbildung heißen zum Beispiel Feuerpfote oder Rabenpfote.'],
      digit: 4,
      next: 'Der SternenClan schickt euch ein Rätsel: „Man klopft an mich, doch ich bin kein Specht. Man öffnet mich, doch ich bin kein Geschenk. Jede Katze muss durch mich hindurch, wenn sie das Lager verlässt.“ Dort wartet die nächste Spur!',
    },
    {
      id: 'ausgang', token: 'q7xr', title: 'Der Lagerausgang', place: 'Haustür',
      map: { x: 306, y: 80 },
      gm: {
        hide: 'QR-Karte außen an die Haustür.',
        prep: 'Pfotenschrift-Tafel (print.html) in der Nähe der Haustür verstecken – z. B. unter der Fußmatte, im Briefkasten oder hinter einem Blumentopf.',
      },
      story: 'Am Lagerausgang hat jemand eine Botschaft in Pfotenschrift hinterlassen. Doch um sie zu lesen, braucht ihr die Pfotenschrift-Tafel – und die ist hier irgendwo versteckt!',
      puzzle: {
        type: 'cipher',
        message: 'WIE VIELE LATERNEN',
        printed: true, // Tafel liegt ausgedruckt versteckt bei der Station (print.html)
        question: 'Findet die Tafel und entschlüsselt die Botschaft: Schreibt unter jedes Zeichen den passenden Buchstaben.',
      },
      hints: [
        'Die Tafel ist ganz in der Nähe der Tür versteckt. Schaut unter, hinter und in Dinge!',
        'Das erste Wort heißt WIE.',
        'Die Botschaft lautet: WIE VIELE LATERNEN?',
      ],
      next: 'Folgt dem Donnerweg in Richtung Sonnenaufgang bis zu seinem Ende – und findet unterwegs die Antwort auf die Frage der Pfotenschrift! Am Ende wachen ein blaues Schild und ein großer Stein über die nächste Spur.',
    },
    {
      id: 'donnerweg', token: 'm3kd', title: 'Am Donnerweg', place: 'Ende der Straße',
      map: { x: 404, y: 176, via: [[306, 151]] },
      gm: {
        hide: 'QR-Karte am blauen Schild bzw. beim großen Stein, wo unsere Straße endet.',
        prep: 'Lösung: 4 Laternen (zur Auswahl stehen 2 bis 7).',
      },
      story: 'Ihr habt den Zweibeinerort durchquert. Nachts wachen hier die Laternen der Zweibeiner über den Donnerweg – und am Tag dieser große Stein. Eine gute Clankatze hat Augen für alles, was um sie herum geschieht.',
      puzzle: {
        type: 'number',
        question: 'Wie viele Laternen der Zweibeiner habt ihr auf dem Weg vom Lager bis hierher gezählt?',
        answer: 4,
        // Zahlen zum Antippen, kreuz und quer verteilt (Reihenfolge wie hier). Nur die 4 ist richtig.
        choices: [6, 3, 7, 2, 5, 4],
      },
      hints: ['Wenn ihr nicht mitgezählt habt: Schaut den Weg zurück und zählt noch einmal.', 'Zählt auch die Laterne, an der ihr gerade steht.'],
      next: 'Biegt ab in Richtung Mittagssonne (Süden). Zu eurer Linken beginnt das offene Land, zu eurer Rechten wächst eine Hecke. Kurz bevor ein weiterer Donnerweg kommt, hat die Hecke eine Lücke – dahinter schlafen viele Monster. Dort hat sich die nächste Spur versteckt.',
    },
    {
      id: 'grenze', token: 'w8tn', title: 'Die Grenze', place: 'An der Lücke in der Hecke',
      map: { x: 396, y: 245 },
      gm: { hide: 'QR-Karte in der Hecke auf der rechten Straßenseite, an der Lücke kurz vor der nächsten Straße (dahinter der Parkplatz).', prep: 'Tablet-Lautstärke voll aufdrehen.' },
      story: 'Hier beginnt das offene Land. Die Eule ist die Wächterin der Grenze – sie verrät euch, ob ihr weitergehen dürft. Seid ganz still und hört genau hin.',
      puzzle: {
        type: 'owl',
        calls: 7,
        question: 'Wie oft hat die Eule gerufen?',
        // Zahlen zum Antippen, kreuz und quer verteilt (Reihenfolge wie hier)
        choices: [6, 9, 4, 7, 5, 8],
      },
      hints: ['Ihr dürft so oft lauschen, wie ihr wollt. Zählt mit den Fingern mit!', 'Es sind mehr als fünf und weniger als zehn Rufe.'],
      digit: 9,
      next: 'Folgt dem Weg weiter nach Süden, am offenen Land entlang. Der erste große Baum auf der linken Seite ist eine mächtige Eiche – unter ihr hat der Clan früher gejagt. Die Beute ist noch da!',
    },
    {
      id: 'feld', token: 'j2pz', title: 'Das Jagdgebiet', place: 'An der großen Eiche',
      map: { x: 364, y: 492, via: [[392, 285], [378, 384]] },
      gm: {
        hide: 'QR-Karte an der großen Eiche – erster großer Baum links (Feldseite), bevor weitere Bäume kommen.',
        prep: 'Die 5 Beutekarten (print.html) im Umkreis von ca. 20 m um die Eiche am Wegrand verstecken – nicht im Acker.',
      },
      story: 'Jagdtraining unter der großen Eiche! Fünf Beutetiere haben sich hier versteckt. Jedes trägt einen Buchstaben. Fangt sie alle!',
      puzzle: {
        type: 'prey',
        // Fotos statt Emojis, damit niemand sie mit der Pfotenschrift verwechselt (Lizenzen: images/beute/LIZENZEN.md)
        prey: [
          { photo: 'images/beute/maus.jpg', name: 'Maus', letter: 'E' },
          { photo: 'images/beute/amsel.jpg', name: 'Amsel', letter: 'I' },
          { photo: 'images/beute/kaninchen.jpg', name: 'Kaninchen', letter: 'C' },
          { photo: 'images/beute/eichhoernchen.jpg', name: 'Eichhörnchen', letter: 'H' },
          { photo: 'images/beute/frosch.jpg', name: 'Frosch', letter: 'E' },
        ],
        question: 'Tragt die Buchstaben der gefangenen Beute in dieser Reihenfolge ein.',
      },
      hints: ['Die Beutekarten sind in der Nähe – sucht an Pfosten, Steinen und im Gras.', 'Es ist ein Baum – ihr werdet ihn bald sehen.'],
      next: 'Richtig – aber der Clan sucht nicht diese Eiche, sondern eine andere! Geht weiter nach Süden. Dort, wo ein weiterer Donnerweg von rechts kommt, beginnt der Wald. Gegenüber, auf der Seite der Pferdeweide, steht eine Eiche mit drei Stämmen. Bei ihr findet ihr die nächste Spur.',
    },
    {
      id: 'waldrand', token: 'r5vb', title: 'Die Wächter-Eiche', place: 'Gegenüber vom Waldrand',
      map: { x: 355, y: 556, via: [[356, 551]] },
      gm: { hide: 'QR-Karte an der Drillingseiche (drei Stämme aus einer Wurzel) gegenüber vom Waldrand, auf der Seite der Pferdekoppel.', prep: '' },
      story: 'Drei Stämme aus einer Wurzel – jeder wächst in seine eigene Richtung, und doch halten sie fest zusammen. So ist es auch in einem Clan. Von hier aus behält die Wächter-Eiche den Weg in den Wald im Blick. Sie lässt euch nur weiter, wenn ihr den Krallen-Code kennt – und den findet ihr nur, wenn alle ihr Wissen teilen.',
      puzzle: {
        type: 'roles',
        order: ['seherin', 'heilerin', 'waechterin', 'faehrte', 'kletterin', 'jaegerin', 'botin', 'kaempferin', 'kundschaft'], // nur vergebene Rollen zählen
        question: 'Auf jeder eurer Rollenkarten steht eine geheime Zahl. Welchen Code ergeben diese Zeichen?',
      },
      hints: ['Holt eure Rollenkarten heraus! Jede hat ein Zeichen und eine Zahl.', 'Sucht die Karten mit genau diesen Zeichen und lest die Zahlen der Reihe nach.'],
      digit: 2,
      next: 'Folgt dem Donnerweg weiter nach Süden, am Wald entlang. Hinter der Wiese, auf der Zweibeiner-Junge einem Ball hinterherjagen, rücken die Bäume wieder an den Weg. Haltet rechts neben dem Weg Ausschau nach großen Felsen – zwischen ihnen liegt der Heilerbau.',
    },
    {
      id: 'heilerbau', token: 'h6cs', title: 'Der Heilerbau', place: 'Bei den Felsen hinter dem Bolzplatz',
      map: { x: 328, y: 758, via: [[347, 645]] },
      gm: { hide: 'QR-Karte bei den 3–4 großen Felsen, ein Stück rechts neben dem Weg hinter dem Bolzplatz.', prep: 'Pergament „Vorrat der Heilerin“ (print.html) in Klarsichthülle unter einen der Felsen legen.' },
      story: 'Zwischen diesen Felsen, geschützt vor Wind und Regen, hatte die alte Heilerin des MondClans ihren Bau. Irgendwo hier hat sie euch ihr Wissen hinterlassen. Vier Clankatzen brauchen Hilfe. Welches Kraut hilft wem?',
      puzzle: {
        type: 'match',
        printed: true, // Vorrat der Heilerin liegt ausgedruckt bei der Station (print.html)
        info: [
          ['Spinnweben', 'stoppen Blutungen'],
          ['Katzenminze', 'hilft gegen Husten'],
          ['Mohnsamen', 'lindern Schmerzen und helfen beim Einschlafen'],
          ['Ringelblume', 'heilt entzündete Wunden'],
          ['Brombeerblätter', 'kühlen Bienenstiche'],
        ],
        pairs: [
          ['Ein Krieger hat sich an einem Dorn die Pfote aufgerissen. Sie blutet stark.', 'Spinnweben'],
          ['Ein Junges hustet die ganze Nacht.', 'Katzenminze'],
          ['Die Wunde einer Ältesten ist rot, heiß und geschwollen.', 'Ringelblume'],
          ['Eine Königin hat Schmerzen und kann nicht schlafen.', 'Mohnsamen'],
        ],
      },
      hints: ['Das Pergament der Heilerin liegt gut geschützt bei den Felsen. Lest die Kräuterliste ganz genau.', 'Jedes Kraut passt nur zu einer Katze – eins bleibt übrig.'],
      next: 'Am Ende des Weges biegt ihr in Richtung Sonnenaufgang ab, am Feld entlang. An der nächsten Ecke biegt der Weg nach Norden – folgt ihm ein kleines Stück bis zu einer Birke mit weißer Rinde. Dort liegen drei Botschaften, angeblich alle vom SternenClan.',
    },
    {
      id: 'verraeter', token: 'x9fa', title: 'Die falsche Spur', place: 'An der Birke',
      map: { x: 461, y: 808, via: [[322, 792], [455, 833]] },
      gm: { hide: 'QR-Karte an der Birke, ein kleines Stück nördlich der Ecke, wo der Feldweg nach Norden abbiegt.', prep: 'Die echten Botschaften beschreiben das Versteck der Truhe (Station 9).' },
      story: 'Drei Botschaften. Aber eine davon stammt vom Spion des SchattenClans! Er ist schlau: Seine Botschaft klingt genau wie die echten. Nur wer sich gut umschaut, durchschaut ihn. Welche ist falsch?',
      puzzle: {
        type: 'traitor',
        messages: [
          'Folgt dem Weg in Richtung Norden, am Obstgarten der Zweibeiner vorbei.',
          'Von der Birke aus seht ihr schon den kleinen See. Geht über die Brücke in Richtung Sonnenaufgang – am anderen Ufer wartet der Schatz.',
          'Wo der Weg in Richtung Sonnenuntergang abbiegt, wacht ein großer Baum über den Schatz des Mondsteins.',
        ],
        fake: 1,
        reason: 'Richtig! Hier gibt es weit und breit keinen See und keine Brücke. Diese Botschaft war vom Spion des SchattenClans – er wollte euch in die Irre führen!',
      },
      hints: ['Schaut euch gut um: Stimmt alles, was in den Botschaften steht?', 'Eine Botschaft beschreibt etwas, das es hier gar nicht gibt.'],
      digit: 7,
      next: 'Geht weiter nach Norden, am Obstgarten entlang. Wo der Weg in Richtung Sonnenuntergang abbiegt, steht ein großer Baum – dort wartet der Schatz des Mondsteins!',
    },
    {
      id: 'mondstein', token: 'z1mo', title: 'Der Schatz des Mondsteins', place: 'Großer Baum an der Ecke',
      map: { x: 486, y: 706 },
      gm: { hide: 'QR-Karte an den großen Baum genau an der Ecke, wo der Weg nach Westen abbiegt. Truhe mit Zahlenschloss ein paar Meter entfernt verstecken (nicht direkt sichtbar).', prep: 'Truhe vorher verstecken, Urkunden + Überraschung hinein, Zahlenschloss zu!' },
      story: 'Hier am großen Baum hat der Clan vor langer Zeit eine Truhe versteckt – darin ruht der Schatz des Mondsteins! Sucht sie gut, sie muss ganz in der Nähe sein. Doch Vorsicht: Die Truhe ist verschlossen und mit einem uralten Bann belegt. Niemand darf sie von diesem Ort forttragen. Nur im Lager, im Kreis des ganzen Clans, lässt sie sich öffnen.',
      puzzle: {
        type: 'touch',
        question: 'Habt ihr die Truhe gefunden? Solange der Bann wirkt, darf die Truhe diesen Ort nicht verlassen. Lichtstern hat euch das Mondsiegel geschickt – es leuchtet auf eurem Tablet. Nur wenn alle gleichzeitig eine Pfote darauflegen, wird der Bann gebrochen. Legt alle einen Finger auf das Siegel und haltet fest!',
      },
      hints: ['Wirklich alle müssen gleichzeitig einen Finger auf das leuchtende Siegel legen – und kurz festhalten.'],
      next: 'Der Bann ist gebrochen! Jetzt dürft ihr den Schatz mitnehmen. Tragt die Truhe gemeinsam ins Lager. Geht am Wäldchen vorbei in Richtung Sonnenuntergang, dann den Donnerweg nach Norden und am Ende wieder zurück ins Lager. Bleibt zusammen – eine echte Clankatze lässt niemanden zurück!',
    },
    {
      id: 'heimkehr', token: 'v4lt', title: 'Heimkehr ins Lager', place: 'Zuhause',
      map: { x: 275, y: 80, via: [[347, 645], [356, 551], [378, 384], [392, 285], [404, 174], [306, 151], [306, 80]] },
      gm: { hide: 'QR-Karte an die Haustür oder auf den Tisch, an dem die Truhe geöffnet wird.', prep: 'Kuchen bereitstellen 🎂' },
      story: 'Ihr seid zurück im Lager! Lichtstern erwartet euch schon. Nur wer die Krallenzeichen kennt, kann die Truhe öffnen und den Schatz des Mondsteins erblicken. Erinnert ihr euch an die Zeichen, die ihr unterwegs gesammelt habt?',
      puzzle: { type: 'lock' },
      hints: [], // werden unten aus den Krallenzeichen erzeugt
      next: null,
    },
  ],
};

export const lockCode = () => GAME.stations.filter(s => s.digit != null).map(s => s.digit).join('');

// Heimkehr: Den Code sollen sich die Kinder gemerkt haben – Tipps verraten ihn nur nach und nach.
const clawStations = GAME.stations.filter(s => s.digit != null);
GAME.stations.find(s => s.id === 'heimkehr').hints = [
  `Ihr habt ${clawStations.length} Krallenzeichen bekommen: ${clawStations.map(s => `„${s.title}“`).join(', ')}. In dieser Reihenfolge ergeben sie den Code.`,
  `Die ersten beiden Krallenzeichen waren ${clawStations[0].digit} und ${clawStations[1].digit}.`,
  `Der ganze Code lautet: ${lockCode()}`,
];

// Stationsnummer als römische Zahl (1 → I, 4 → IV, 10 → X)
export function roman(n) {
  return [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
    .reduce((out, [v, r]) => { while (n >= v) { out += r; n -= v; } return out; }, '');
}
