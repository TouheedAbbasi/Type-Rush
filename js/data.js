(function (global) {
  'use strict';

  const DIFFICULTIES = {
    beginner: {
      id: 'beginner',
      label: 'Beginner',
      paceHint: 'AI pace 20-32 WPM',
      ais: [
        { name: 'K. Vance', carName: 'Crimson GT', baseWpm: 20, variance: 3.0, color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
        { name: 'M. Sato', carName: 'Cobalt RS', baseWpm: 26, variance: 3.5, color: '#3B82F6', stripe: '#E2E8F0', accent: '#1E40AF' },
        { name: 'L. Rossi', carName: 'Amber V8', baseWpm: 32, variance: 4.0, color: '#F59E0B', stripe: '#18181B', accent: '#92400E' }
      ]
    },
    easy: {
      id: 'easy',
      label: 'Easy',
      paceHint: 'AI pace 32-46 WPM',
      ais: [
        { name: 'K. Vance', carName: 'Crimson GT', baseWpm: 32, variance: 4.0, color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
        { name: 'M. Sato', carName: 'Cobalt RS', baseWpm: 39, variance: 4.5, color: '#3B82F6', stripe: '#E2E8F0', accent: '#1E40AF' },
        { name: 'L. Rossi', carName: 'Amber V8', baseWpm: 46, variance: 5.0, color: '#F59E0B', stripe: '#18181B', accent: '#92400E' }
      ]
    },
    medium: {
      id: 'medium',
      label: 'Medium',
      paceHint: 'AI pace 45-65 WPM',
      ais: [
        { name: 'K. Vance', carName: 'Crimson GT', baseWpm: 45, variance: 5.0, color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
        { name: 'M. Sato', carName: 'Cobalt RS', baseWpm: 55, variance: 5.5, color: '#3B82F6', stripe: '#E2E8F0', accent: '#1E40AF' },
        { name: 'L. Rossi', carName: 'Amber V8', baseWpm: 65, variance: 6.0, color: '#F59E0B', stripe: '#18181B', accent: '#92400E' }
      ]
    },
    hard: {
      id: 'hard',
      label: 'Hard',
      paceHint: 'AI pace 62-86 WPM',
      ais: [
        { name: 'K. Vance', carName: 'Crimson GT', baseWpm: 62, variance: 6.0, color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
        { name: 'M. Sato', carName: 'Cobalt RS', baseWpm: 74, variance: 6.5, color: '#3B82F6', stripe: '#E2E8F0', accent: '#1E40AF' },
        { name: 'L. Rossi', carName: 'Amber V8', baseWpm: 86, variance: 7.0, color: '#F59E0B', stripe: '#18181B', accent: '#92400E' }
      ]
    },
    expert: {
      id: 'expert',
      label: 'Expert',
      paceHint: 'AI pace 80-110 WPM',
      ais: [
        { name: 'K. Vance', carName: 'Crimson GT', baseWpm: 80, variance: 7.0, color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
        { name: 'M. Sato', carName: 'Cobalt RS', baseWpm: 95, variance: 7.5, color: '#3B82F6', stripe: '#E2E8F0', accent: '#1E40AF' },
        { name: 'L. Rossi', carName: 'Amber V8', baseWpm: 110, variance: 8.5, color: '#F59E0B', stripe: '#18181B', accent: '#92400E' }
      ]
    }
  };

  const CATEGORIES = [
    {
      id: 'football',
      name: 'Football',
      subtitle: 'Messi, Ronaldo, World Cup, tactics and club history',
      passages: [
        'Lionel Messi lifted the World Cup trophy in Qatar after an unforgettable final against France that ended in a dramatic penalty shootout.',
        'Cristiano Ronaldo transformed modern wing play into a relentless goal scoring machine across England, Spain, and Italy.',
        'The FIFA World Cup began in Uruguay in 1930 and grew into the most watched sporting tournament on the planet.',
        'Barcelona mastered short passing triangles and high pressing under Pep Guardiola, turning possession into both shield and sword.',
        'Real Madrid built an unmatched European legacy by winning consecutive Champions League finals with calm composure under pressure.',
        'Diego Maradona dazzled Mexico in 1986 with close ball control, fearless dribbling, and match winning vision in every knockout tie.',
        'Pele won three World Cups with Brazil and became a global symbol of creative flair, balance, and attacking joy.',
        'Modern fullbacks operate like wide midfielders, overlapping down the touchline to stretch compact five man defensive lines.',
        'A perfectly timed through ball splits two center backs and rewards a striker who curves a run behind the offside line.',
        'Goalkeepers today act as the first playmaker, launching accurate forty meter passes straight into the midfield pivot.',
        'Derby matches carry decades of local pride where form vanishes and every tackle draws a roar from the packed terraces.',
        'Johan Cruyff reshaped tactical thinking with total football, proving that defenders and forwards could fluidly trade spaces.'
      ]
    },
    {
      id: 'anime',
      name: 'Anime',
      subtitle: 'One Piece, Naruto, Dragon Ball and acclaimed series',
      passages: [
        'Monkey D. Luffy sails across the treacherous Grand Line with the Straw Hat crew in search of the legendary treasure One Piece.',
        'Naruto Uzumaki grew from an overlooked orphan in the Hidden Leaf Village into a respected Hokage through grit and loyalty.',
        'Goku trains under extreme gravity to break past every physical limit and protect Earth from cosmic rivals in Dragon Ball.',
        'Studio Ghibli animators paint lush clouds, drifting lanterns, and quiet train rides that feel alive with human warmth.',
        'In Attack on Titan, scouts soar between towering stone walls using twin grappling cables to defend humanity from giants.',
        'Demon Slayer pairs fluid sword choreography with traditional water and flame brushwork that bursts across every combat frame.',
        'Fullmetal Alchemist follows two brothers searching for truth while learning that every equivalent exchange carries a human cost.',
        'Haikyu captures the split second tension of a volleyball spike, turning athletic teamwork and practice into pure drama.',
        'Cowboy Bebop blends jazz improvisation, lonely space stations, and sharp bounty hunter stories into an enduring classic.',
        'Anime voice actors record dialogue together in studios to capture genuine timing, breath, and emotional resonance.',
        'Roronoa Zoro wields three katanas with unwavering discipline, vowing never to lose another duel on his path to mastery.',
        'My Hero Academia imagines a society where everyday quirks shape rescue heroes, high school rivalries, and public trust.'
      ]
    },
    {
      id: 'movies',
      name: 'Movies',
      subtitle: 'Marvel, Batman, Hollywood craft and classic cinema',
      passages: [
        'The Dark Knight elevated superhero filmmaking by treating Gotham City like a tense crime thriller driven by moral choices.',
        'Marvel Studios connected dozens of solo adventures into a single crossover saga that rewarded loyal audiences around the world.',
        'Christopher Nolan prefers practical miniature explosions, real IMAX film stock, and ticking musical scores over digital shortcuts.',
        'Cinematographers shape mood through lens choice, backlight shadows, and slow camera tracking shots down quiet hallways.',
        'Alfred Hitchcock built unbearable suspense not by hiding danger, but by letting the audience see the ticking clock early.',
        'Pixar storytellers rewrite scripts dozens of times until every comedic gag supports a genuine emotional turning point.',
        'Blade Runner imagined rain soaked neon alleys and towering holograms that defined science fiction design for four decades.',
        'Film editors control the heartbeat of a movie, deciding the exact frame where a cut lands for maximum surprise or laughter.',
        'John Williams wrote iconic brass fanfares and sweeping string themes that audiences recognize within the first three notes.',
        'Sound designers layer gravel footsteps, distant sirens, and wind gusts so fictional worlds feel solid and three dimensional.',
        'Batman relies on detective instincts, silent gliding capes, and sharp tactical preparation rather than superhuman strength.',
        'Classic Hollywood westerns framed lone riders against wide desert canyons to explore duty, law, and changing frontiers.'
      ]
    },
    {
      id: 'science',
      name: 'Science',
      subtitle: 'Space, planets, physics and landmark discoveries',
      passages: [
        'The James Webb Space Telescope orbits beyond the Moon, capturing infrared light from galaxies born shortly after the Big Bang.',
        'Jupiter acts like a gravitational shepherd, using its massive field to deflect comets and asteroids away from inner planets.',
        'Albert Einstein showed that gravity is not an invisible pull, but the gentle curvature of spacetime around heavy objects.',
        'Deep beneath the ocean floor, hydrothermal vents support thriving ecosystems powered by chemical energy instead of sunlight.',
        'Light takes roughly eight minutes to travel from the surface of the Sun across empty space to reach our planet.',
        'DNA stores genetic instructions using four chemical bases arranged in a twisted double helix inside nearly every living cell.',
        'Saturn spins so rapidly on its axis that the gas giant bulges visibly outward along its wide golden equator.',
        'Marie Curie pioneered research into radioactivity and became the first scientist to earn Nobel Prizes in two different fields.',
        'Black holes warp time near their event horizon, slowing clocks down relative to observers drifting safely far away.',
        'Superconductors carry electric current with zero resistance when cooled below a critical threshold near absolute zero.',
        'Mars hosts Olympus Mons, a towering shield volcano nearly three times taller than Mount Everest above sea level.',
        'Photosynthesis converts carbon dioxide, water, and morning sunlight into oxygen and stored chemical fuel for life on Earth.'
      ]
    },
    {
      id: 'sports',
      name: 'Sports',
      subtitle: 'Cricket, tennis, Olympics, Formula 1 and athletics',
      passages: [
        'In Test cricket, patience over five days tests technique, concentration, and shifting pitch conditions under changing skies.',
        'A Wimbledon rally on fresh grass demands low footwork, crisp volleys, and split second anticipation at the net.',
        'Olympic sprinters explode out of starting blocks within a tenth of a second, chasing hundredths of a second down the straight.',
        'Formula One pit crews swap four racing tires in under two seconds with synchronized precision during high pressure stops.',
        'Basketball point guards read defensive switches in real time, threading bounce passes through narrow lanes to open shooters.',
        'Tour de France cyclists climb steep alpine switchbacks for hours before descending misty mountain passes at highway speeds.',
        'Swimmers shave drag through streamlined underwater dolphin kicks off every wall turn in an Olympic fifty meter pool.',
        'A curling stone glides smoothly across pebbled ice while sweepers polish the path ahead to adjust curl and distance.',
        'Decathlon athletes train across ten track and field disciplines, balancing explosive sprinting power with endurance runs.',
        'Boxing footwork creates angles for clean counterpunches while keeping balance centered over both feet inside the ring.',
        'Fast bowlers swing a leather cricket ball laterally through humid air to beat the outside edge of a defensive bat.',
        'Marathon runners pace oxygen intake and stride cadence across forty two kilometers to finish strong in the final mile.'
      ]
    },
    {
      id: 'technology',
      name: 'Technology',
      subtitle: 'Programming, artificial intelligence, hardware and web systems',
      passages: [
        'Modern processors pack billions of microscopic transistors onto silicon wafers smaller than a human fingernail.',
        'Clean software architecture separates core logic from user interfaces so teams can test and update modules safely.',
        'Artificial intelligence models learn statistical patterns from vast datasets to summarize text, detect anomalies, and assist engineers.',
        'Fiber optic cables transmit internet traffic across continents as rapid pulses of laser light bouncing inside glass strands.',
        'Version control systems track every line changed in a codebase, letting developers branch experiments and merge fixes cleanly.',
        'Linux powers cloud servers, supercomputers, and embedded devices around the globe thanks to its stable open source kernel.',
        'Public key cryptography allows strangers to exchange private messages securely over untrusted networks without sharing secrets first.',
        'Browser rendering engines parse HTML, build layout trees, and paint pixels at sixty frames per second for smooth scrolling.',
        'Solid state drives store data in flash memory cells with no spinning disks, delivering near instant file access and boot times.',
        'Automated unit tests catch subtle edge case bugs before new releases ever reach production servers or end users.',
        'Graph databases excel at tracing deep connections across social networks, supply chains, and real time recommendation engines.',
        'Well designed keyboards reduce finger travel and improve typing rhythm during long coding and writing sessions.'
      ]
    },
    {
      id: 'general',
      name: 'General Knowledge',
      subtitle: 'History, geography, architecture and remarkable world facts',
      passages: [
        'The Amazon rainforest generates a large share of its own rainfall through moisture released daily by billions of tall trees.',
        'Ancient Polynesian navigators crossed vast stretches of the Pacific Ocean by reading star paths, swells, and migrating birds.',
        'The Library of Alexandria collected scrolls from passing merchant ships to preserve astronomy, poetry, and early medicine.',
        'Istanbul sits across two continents, linking Europe and Asia across the narrow waters of the Bosphorus Strait.',
        'Honey discovered inside sealed Egyptian tombs remains edible after three thousand years because low moisture stops spoilage.',
        'The Silk Road connected Chinese silk workshops with Mediterranean ports, carrying paper, spices, and new ideas across deserts.',
        'Iceland draws most of its home heating and electricity from natural geothermal steam and rushing glacial waterfalls.',
        'Octopuses possess three hearts, blue copper based blood, and independent nerve clusters inside each flexible arm.',
        'Machu Picchu was engineered high in the Andes with dry stone walls fitted so tightly that tremors lock them together.',
        'Standard time zones were introduced after railways expanded, allowing distant stations to coordinate departure schedules safely.',
        'Mariana Trench plunges nearly eleven kilometers below the Pacific surface, deeper than the highest mountain peak stands tall.',
        'The printing press dramatically lowered the cost of books, accelerating literacy, science, and public debate across Europe.'
      ]
    }
  ];

  const TRACK_THEME_ORDER = ['mountain', 'cyber', 'beach'];

  const TRACK_THEMES = {
    mountain: {
      id: 'mountain',
      label: 'Mountain Pass',
      subtitle: 'Alpine peaks & steel bridges',
      swatch: '#4ADE80',
      stageBg: '#102138'
    },
    cyber: {
      id: 'cyber',
      label: 'Cyber City',
      subtitle: 'Neon skyline & skyways',
      swatch: '#38BDF8',
      stageBg: '#120c28'
    },
    beach: {
      id: 'beach',
      label: 'Beachside',
      subtitle: 'Golden coast & palm piers',
      swatch: '#FBBF24',
      stageBg: '#1d4e6b'
    }
  };

  const KART_COLORS = [
    { id: 'lime', label: 'Apex Lime', color: '#84CC16', stripe: '#0F172A', accent: '#4D7C0F' },
    { id: 'cyan', label: 'Velocity Cyan', color: '#06B6D4', stripe: '#0F172A', accent: '#0E7490' },
    { id: 'crimson', label: 'Crimson Blaze', color: '#EF4444', stripe: '#F8FAFC', accent: '#991B1B' },
    { id: 'gold', label: 'Solar Gold', color: '#FACC15', stripe: '#18181B', accent: '#A16207' },
    { id: 'magenta', label: 'Hyper Magenta', color: '#EC4899', stripe: '#F8FAFC', accent: '#9D174D' },
    { id: 'violet', label: 'Electric Violet', color: '#8B5CF6', stripe: '#F8FAFC', accent: '#5B21B6' },
    { id: 'orange', label: 'Blaze Orange', color: '#F97316', stripe: '#18181B', accent: '#9A3412' },
    { id: 'pearl', label: 'Ice Pearl', color: '#E2E8F0', stripe: '#0F172A', accent: '#64748B' }
  ];

  function getKartPalette(hexColor) {
    const normalized = String(hexColor || '#84CC16').trim().toUpperCase();
    for (let i = 0; i < KART_COLORS.length; i++) {
      if (KART_COLORS[i].color.toUpperCase() === normalized) {
        return KART_COLORS[i];
      }
    }
    const clean = /^#[0-9A-F]{6}$/.test(normalized) ? normalized : '#84CC16';
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const darken = function (ch) {
      return Math.max(0, Math.round(ch * 0.58)).toString(16).padStart(2, '0');
    };
    return {
      id: 'custom',
      label: 'Custom',
      color: clean,
      stripe: lum > 0.58 ? '#0F172A' : '#F8FAFC',
      accent: '#' + darken(r) + darken(g) + darken(b)
    };
  }

  const WEATHER_TYPES = {
    clear: {
      id: 'clear',
      label: 'Clear Skies',
      shortLabel: 'Clear',
      handlingLabel: 'Standard Grip',
      accelMult: 1.0,
      responseMult: 1.0,
      coastDrag: 1.0,
      steerResponse: 4.6,
      driftSway: 0.0,
      aiPaceMult: 1.0
    },
    rain: {
      id: 'rain',
      label: 'Heavy Rain',
      shortLabel: 'Rain',
      handlingLabel: 'Wet Grip',
      accelMult: 0.95,
      responseMult: 0.86,
      coastDrag: 1.09,
      steerResponse: 3.1,
      driftSway: 0.045,
      aiPaceMult: 0.97
    },
    snow: {
      id: 'snow',
      label: 'Snowfall',
      shortLabel: 'Snow',
      handlingLabel: 'Snow Drift',
      accelMult: 0.92,
      responseMult: 0.78,
      coastDrag: 1.14,
      steerResponse: 2.4,
      driftSway: 0.068,
      aiPaceMult: 0.95
    }
  };

  const ACHIEVEMENTS = [
    {
      id: 'first_win',
      title: 'First Podium',
      description: 'Win your first go-kart race',
      tier: 'bronze',
      icon: 'trophy',
      metric: 'wins',
      target: 1,
      unit: 'Win'
    },
    {
      id: 'wpm_60',
      title: '60 WPM Sprinter',
      description: 'Average 60+ WPM in a race',
      tier: 'bronze',
      icon: 'gauge',
      metric: 'bestWpm',
      target: 60,
      unit: 'WPM'
    },
    {
      id: 'wpm_100',
      title: '100 WPM Club',
      description: 'Average 100+ WPM in a race',
      tier: 'gold',
      icon: 'bolt',
      metric: 'bestWpm',
      target: 100,
      unit: 'WPM'
    },
    {
      id: 'streak_5',
      title: 'Hot Streak',
      description: 'Win 5 consecutive races',
      tier: 'silver',
      icon: 'flame',
      metric: 'bestWinStreak',
      target: 5,
      unit: 'Wins'
    },
    {
      id: 'streak_10',
      title: '10 Consecutive Wins',
      description: 'Win 10 races in a row',
      tier: 'platinum',
      icon: 'crown',
      metric: 'bestWinStreak',
      target: 10,
      unit: 'Wins'
    },
    {
      id: 'sharpshooter',
      title: 'Zero-Typo Lap',
      description: '100% accuracy in a race (10+ words)',
      tier: 'silver',
      icon: 'target',
      metric: 'perfectRaces',
      target: 1,
      unit: 'Race'
    },
    {
      id: 'speed_280',
      title: 'Nitro Overdrive',
      description: 'Reach 280+ km/h in a race',
      tier: 'gold',
      icon: 'rocket',
      metric: 'topSpeed',
      target: 280,
      unit: 'km/h'
    },
    {
      id: 'veteran_25',
      title: 'Circuit Veteran',
      description: 'Complete 25 total races',
      tier: 'silver',
      icon: 'flag',
      metric: 'racesCompleted',
      target: 25,
      unit: 'Races'
    }
  ];

  const TOPIC_OPTIONS = [{ id: 'all', label: 'All Random' }]
    .concat(CATEGORIES.map(function (c) { return { id: c.id, label: c.name }; }))
    .concat([{ id: 'custom', label: 'Custom Text' }]);

  // Consistent speed conversion used identically by player physics and AI pace
  function wpmToKmh(wpm) {
    if (wpm <= 0) return 0;
    return 32 + Math.pow(wpm, 0.88) * 3.15;
  }

  function kmhToMps(kmh) {
    return kmh / 3.6;
  }

  global.TypeRushData = {
    DIFFICULTIES: DIFFICULTIES,
    TRACK_THEME_ORDER: TRACK_THEME_ORDER,
    TRACK_THEMES: TRACK_THEMES,
    WEATHER_TYPES: WEATHER_TYPES,
    ACHIEVEMENTS: ACHIEVEMENTS,
    KART_COLORS: KART_COLORS,
    TOPIC_OPTIONS: TOPIC_OPTIONS,
    getKartPalette: getKartPalette,
    CATEGORIES: CATEGORIES,
    wpmToKmh: wpmToKmh,
    kmhToMps: kmhToMps
  };
})(window);
