// What the night does to the music. Change the numbers, save, reload the page.
// "from" is the reading, "to" is what the sound does at each end of it. Anything in between slides.
window.NIGHT = {
  // one photo behind the night each day, in this order, then round again. Add a file to photos/ and its name here
  photos: ['photos/pediment.jpg', 'photos/stadium.jpg', 'photos/skyline.jpg', 'photos/garden.jpg',
           'photos/lights.jpg', 'photos/facade.jpg', 'photos/court.jpg', 'photos/carriage.jpg',
           'photos/mountain.jpg', 'photos/globe.jpg', 'photos/towers.jpg', 'photos/window.jpg'],

  // the headline takes a colour from the photo behind it, kept pale enough to read. A photo not listed here gets cream
  words: { garden:'#ffd6cb', lights:'#a9f2d2', court:'#d6eba6', carriage:'#ffe47e', globe:'#ffe09a', towers:'#c8e2ff', pediment:'#cde2ff', stadium:'#d0e9f2',
           skyline:'#ffcda6', mountain:'#cfe8ea', facade:'#ffe58f', window:'#dcf2c4' },

  glide: 1.5,                      // seconds a change takes to arrive

  // how loud each part of the song is (0 is silent). These are blizzard's own levels in doux
  mix: { lead: 1, keys: 1, bass: 1, drone: .35, hats: 1, kick: 1 },

  volume: .5,                      // everything together, before it is evened out

  // which parts belong to each condition (while it rains or snows, the drone belongs to that). The kick belongs to none: it always plays
  layers: { sun: ['keys'], air: ['lead'], wind: ['bass', 'drone'], trains: ['hats'] },

  // the effects and amounts below are blizzard's, from doux
  temperature: {                   // °F, on the lead: clean in the cold, wider and dirtier as it warms
    from: [10, 100], curve: .8,
    echo: .9, repeats: .65,        // bouncing between the ears
    drive: .5, driven: .8,         // how hard it is pushed, and how much of that you hear
    wide: .7,
    sway: .55                      // slowly from side to side
  },
  sun: {                           // worked out from the place and the time, on the whole song
    from: [-12, 40],               // degrees above the horizon, for the light in the picture
    halfSpeed: { lead: 10, keys: -.8 },   // under this many degrees the part plays at half speed, an octave down: the lead when the sun is low, the keys once it has set
    topEnd: [-5, 3],               // darker at night, brighter at noon (dB)
    hall: .25,                     // the room that opens at night
    breath: .7,                    // a slow filter opening and closing over everything but the kick, deepest at night
    nightRhythm: .5                // how far the bass and hats step back at night
  },
  wind: {                          // mph, on the bass
    from: [0, 40],
    drive: .7, driven: .85,
    wide: .7,
    lean: .3                       // toward the side the wind comes from
  },
  trains: {                        // number of lines delayed, on the hats
    from: [0, 6],
    bits: [8, 3],                  // crushed further with every delay
    echo: .65, repeats: .7,
    squeeze: [4, 12]               // and the whole song pulled tighter
  },
  rain: {                          // mm an hour
    from: [0, 8],
    curve: .7,                     // under 1, light rain already does something
    drone: [.6, .75],              // how loud the drone is, against its dry level
    patter: [1.3, 5.5],            // drops a second from each of the four choppers
    held: [.3, .06],               // how much of the unbroken drone stays underneath
    spread: [.45, .95],            // how far left and right the drops land
    room: [.25, .55]               // the reverb the drops fall into
  },
  snow: {                          // cm an hour
    from: [0, 3],
    softness: [7000, 2500],        // more snow softens everything (Hz)
    drone: [1.2, 1.6]
  },

  // "what else I do": the same photo mirrored, and darker so it reads as another place
  side: { Flip: 1, Base: .15, Ink: .3 },

  // what the same readings do to the glyphs
  glyphs: {
    temperature: { from: [15, 85], weight: [.62, 1.25], light: [0, 1] },     // colder: finer strokes and cooler light; warmer: heavier and warmer
    wind: { from: [0, 20], bend: [.12, .8], speed: [.18, 1.1] },
    trains: { slip: [.18, .45] },                            // how much of the picture glides out of line on the hats
    kick: { pull: .8 },                                      // how far rows are drawn sideways on the kick
    rain: { density: [.12, .6] },
    snow: { density: [.15, .7] }
  }
};
