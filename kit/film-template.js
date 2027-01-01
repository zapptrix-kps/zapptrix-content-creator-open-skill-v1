// A film. Copy this file to build/source/film.js, change it, then run: node scripts/build_film.mjs <project folder>
// The frame is 360 x 640 units; 1 unit is 3 px. T is the time in the film, t the time in the scene. Draw everything from them: no timers, no random numbers.
const { h, film, piece, effect, Put, Words, colour } = Kit;
film({
  duration: 9, size: [1080, 1920], theme: "Studio",
  scenes: [
    { at: 0, on: "accent", draw: ({ T }) => [
      h(Put, { key: 1, y: 250 }, h(Words, { T, list: [["Pasta", .3], ["in", .5]], size: 40, weight: 500 })),
      h(Put, { key: 2, y: 300 }, h(Words, { T, list: [["three", .8], ["minutes", 1.05]], size: 50, dir: 1 }))] },
    // camera: [second, look at x, y, zoom, tilt, turn, roll]. It swings to the next key, and drifts in between.
    { at: 3, on: "background", camera: [[0, 180, 250, .95, 12, 9, -2], [1.6, 180, 290, 1.12, 10, -8, 2]], draw: ({ t }) => h(Put, { y: 280, z: 20 }, h("div", { style: effect("E01", t - .2) }, piece("C22", t, { size: 1.05 }))) },
    { at: 6, on: "teal", draw: ({ t }) => h(Put, { y: 300 }, h("div", { style: effect("E02", t - .2) }, piece("C34", t))) },
  ],
  cuts: ["T03", ["T02", { dir: "up" }]],
});
