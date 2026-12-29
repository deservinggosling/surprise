/* ==========================================================================
   config.js — Single-File Personalization (Limu · From Nobel)
   Edit ONLY the words inside quotes — every scene updates automatically!
   ========================================================================== */

window.BDAY_CONFIG = {
  // Birthday Girl's Name / Nickname
  name: "Limu",

  // Letters that physically light up as 3D marquee bulbs on the wall!
  marqueeText: "LIMU",

  // Who the surprise is from (100% Bestie energy — strictly platonic)
  from: "Nobel",
  dateLine: "DEC 29, 2026",

  // VIP Backstage Gate — Special Login (case-insensitive, trimmed automatically)
  auth: {
    enabled: true,
    username: "limu🍋",
    password: "dec29",
    badge: "VIP BACKSTAGE PASS · DEC 29",
    heading: "Private Room. Limu Only.",
    sub: "Locked by Nobel. Enter your special pass to step inside.",
    hintText: "Hint: Username = your nickname + 🍋 · Passcode = month (3 letters) + date",
    roasts: [
      "Wrong pass, intruder! Try again — bestie check failed.",
      "Nope! Nijer naam (emoji shoho!) ar birthday date vule geli naki?",
      "Still locked! Tap 'Need a hint?' below, legend."
    ]
  },

  // Optional: drop a real MP3 into assets/ (e.g. "assets/song.mp3") to play it
  // instead of the built-in warm music-box / Rhodes birthday soundtrack
  musicSrc: "",

  // Set an age number (e.g. 21) for number candles, or keep null for 5 classic candles
  age: null,
  candleCount: 5,

  // Opening dark-room screenplay lines
  dark: {
    roomPrefix: "INT. MIDNIGHT ROOM — ",
    lead: "A little birthday surprise for you, Limu — from Nobel.",
    line: "It’s quiet in here. Sound on, if you can.",
    cordLabel: "Pull for the lights",
    cordHint: "Drag the brass pull down — or just tap it.",
    lightsUp: "That’s better. Now let’s put a song on.",
    playRecord: "Put the record on"
  },

  // 35mm Carousel Slide Projector memories (swap with real photos anytime!)
  slides: [
    {
      src: "assets/mem-01-chai.jpg",
      caption: "Cha, endless gossip & the best unpaid therapy sessions."
    },
    {
      src: "assets/mem-02-twilight.jpg",
      caption: "Unplanned evening hangouts that always beat the big plans."
    },
    {
      src: "assets/mem-03-analog.jpg",
      caption: "Zero-filter laughs & inside jokes only we get."
    },
    {
      src: "assets/mem-04-lanterns.jpg",
      caption: "Here’s to every unforgettable chapter waiting for you in 2027."
    }
  ],

  // Optional portrait shown on the "STARRING" opening projector slide
  starringPortrait: "assets/hero-backdrop.jpg",

  // Physical Cue-Card Stack from Nobel (strictly bestie / platonic vibe)
  cards: [
    {
      from: "NOTE 01 · FROM NOBEL",
      title: "Hey Limu,",
      body: "Normally ami shudhu roast ar random meme pathai — kintu ajke tomar birthday, tai amar torof theke ekta proper surprise toh banta hai."
    },
    {
      from: "NOTE 02 · BESTIE CHECK",
      title: "Permanent Cha & Gossip Partner",
      body: "Ek cup gorom cha ar tomar shathe ghontar por ghonta kotha — literally undefeated therapy. Never change this energy!"
    },
    {
      from: "NOTE 03 · 2 AM ENERGY",
      title: "Always There When It Counts",
      body: "Raat 2tay random drama hok ba serious kotha — tumi always shobar age ready thako. Genuinely lucky to have a bestie like you, Limu."
    },
    {
      from: "NOTE 04 · ZERO FILTER",
      title: "Chaos & Non-Stop Laughs",
      body: "Unplanned hangouts, stupid inside jokes, ar non-stop hashi — tomar shathe thakle boring din-o iconic hoye jay."
    },
    {
      from: "NOTE 05 · FOR 2027",
      title: "Biggest Wins Loading",
      body: "Wishing you peaceful mornings, zero unnecessary stress, ar 2027-e tomar shobcheye boro dreams shotti hok. Always rooting for you!"
    },
    {
      from: "NOTE 06 · FINAL DEAL",
      title: "Happy Birthday, Limu!",
      body: "Jotoi roast kori, truth holo — you’re genuinely one of the best friends anyone could ask for. Ar ajker birthday treat kintu double lagbe! — Nobel"
    }
  ],

  letterHeading: "BIRTHDAY NOTES FOR LIMU",
  letterSignoff: "Always in your corner, bestie — Nobel.",
  curtainNote: "Keep this link whenever you want to turn the lights back on."
};
