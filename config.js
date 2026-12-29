/* ==========================================================================
   config.js — Single-File Personalization (Bestie & All-Friends Edition)
   Edit ONLY the words inside quotes — every scene updates automatically!
   ========================================================================== */

window.BDAY_CONFIG = {
  // Birthday Girl's Name / Nickname
  name: "Bestie",

  // Letters that physically light up as 3D marquee bulbs on the wall!
  // (Supports 1–2 words, 3–16 chars — automatically fits 1 or 2 lines)
  marqueeText: "BESTIE",

  // Presented by (100% platonic Bestie + Whole Squad vibe — never romantic)
  from: "All Your Friends",
  dateLine: "DEC 29, 2026",

  // Optional: drop a real MP3 into assets/ (e.g. "assets/song.mp3") to play it
  // instead of the built-in warm music-box / Rhodes birthday arrangement!
  musicSrc: "",

  // Candles on the cake: set an age number (e.g. 21) for number candles,
  // or keep null for 5 classic twisted striped birthday candles
  age: null,
  candleCount: 5,

  // Opening dark-room screenplay lines
  dark: {
    roomPrefix: "INT. MIDNIGHT ROOM — ",
    lead: "A little surprise from all of us.",
    line: "It’s quiet in here. Sound on, if you can.",
    cordLabel: "Pull for the lights",
    cordHint: "Drag the brass pull down — or just tap it.",
    lightsUp: "That’s better. Now let’s put a song on.",
    playRecord: "Put the record on"
  },

  // 35mm Carousel Slide Projector memories (swap with real group photos anytime!)
  // Both portrait (3:4) and landscape (16:9) photos display whole — zero face cropping!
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
      caption: "Zero-filter laughs & inside jokes only our gang understands."
    },
    {
      src: "assets/mem-04-lanterns.jpg",
      caption: "Here’s to every unforgettable chapter waiting in 2027."
    }
  ],

  // Optional portrait shown on the "STARRING" opening projector slide
  // (Set to "" if you want just her name in warm projector light)
  starringPortrait: "assets/hero-backdrop.jpg",

  // Physical Cue-Card Stack from All Your Friends (100% Bestie + Squad!)
  cards: [
    {
      from: "FROM ALL OF US",
      title: "Hey Bestie,",
      body: "Normally amra group-e shudhu roast ar meme share kori — kintu ajke tomar birthday, tai amader shobar torof theke ekta proper tribute toh banta hai."
    },
    {
      from: "FRIEND 01",
      title: "The Late-Night Listener",
      body: "Tumi chara amader shob hangouts literally half-empty lage. Wishing you endless laughs, zero stress, ar 2027-e shobcheye boro wins!"
    },
    {
      from: "FRIEND 02",
      title: "2 AM Group-Chat Energy",
      body: "Raat 2tay random drama shonar jonno always ready thako. Stay chaotic, stay iconic — ar ajker birthday treat kintu double lagbe!"
    },
    {
      from: "FRIEND 03",
      title: "Permanent Cha Partner",
      body: "Ek cup gorom cha ar tomar shathe 3 ghonta adda — undefeated combo. May this year bring peaceful mornings & unforgettable trips with the gang."
    },
    {
      from: "FRIEND 04",
      title: "Your Hype Squad",
      body: "Always proud of the person you’re becoming. Never doubt yourself for a second — amra shobai always tomar pashe achi. Keep shining!"
    },
    {
      from: "FRIEND 05",
      title: "The Roast & Sweet One",
      body: "Jotoi roast kori, truth holo — genuinely one of the best friends anyone could ever ask for. Never change, legend. Happy Birthday!"
    }
  ],

  letterHeading: "NOTES FROM THE WHOLE SQUAD",
  letterSignoff: "Always in your corner — All Your Friends.",
  curtainNote: "Keep this link whenever you want to turn the lights back on."
};
