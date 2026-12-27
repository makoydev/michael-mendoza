// Eyepiece data. fl focal length mm, af apparent field deg, fs field stop mm (0 = not published, use af/mag),
// er eye relief mm (0 = not published), w body width mm (0 = unknown).
// edge (0-1 softness at the field edge at f/5.7) and glare (0-1 halo round bright lights) are estimates from reviews.
const SCOPE = { ap: 82, fl: 470 };
const FAMILIES = [
  { id: 'xw', name: 'Pentax XW', chip: 'Pentax XW', w: 61, note: 'Among the least scatter around bright lights, comfortable eye relief, very sharp in the middle.', list: [
    [20, 70, 0, 20, .42, .16, 'Bright and wide, but the edge needs a touch of refocus.'],
    [14, 70, 0, 20, .36, .16, 'Known for some field curvature, so the outer field goes softer than the 10.'],
    [10, 70, 12.4, 20, .1, .14, 'Dark sky, tight lights, sharp nearly to the edge.'],
    [7, 70, 8.8, 20, .08, .14, 'A strong step up for the Moon and distant buildings.'],
    [5, 70, 0, 20, .08, .15, 'High power. Shimmer and binocular alignment start to matter.'],
    [3.5, 70, 0, 20, .08, .15, 'Past what most people enjoy in an 82 mm binocular. Dim, and very picky on alignment.']] },
  { id: 'morph', name: 'Baader Morpheus', chip: 'Morpheus', w: 55, note: 'A wider window than the XW with only slightly more scatter, and narrower bodies.', list: [
    [17.5, 76, 23.55, 19, .16, .22, 'Big, bright and flat. A lovely sweeping eyepiece.'],
    [14, 76, 18.85, 18.5, .2, .22, 'Flatter than the XW 14, with a trace of colour at the edge.'],
    [12.5, 76, 16.8, 20, .16, .22, 'A comfortable middle power with a big window.'],
    [9, 76, 12.1, 21, .11, .2, 'Nearly the same true field as the XW 10, at a bit more power.'],
    [6.5, 76, 8.75, 18.5, .09, .2, 'High power that still feels roomy.'],
    [4.5, 76, 6.1, 17.5, .09, .22, 'Around the limit owners suggest for these binoculars.']] },
  { id: 'delos', name: 'Tele Vue Delos', chip: 'Delos', w: 0, note: 'The XW\u2019s closest rival: 72 degrees, 20 mm eye relief, well corrected.', list: [
    [17.3, 72, 21.2, 20, .12, .16, 'Bright, wide and flat.'],
    [14, 72, 17.3, 20, .1, .16, 'Cleaner edges than the XW 14.'],
    [12, 72, 15, 20, .08, .16, 'A calm general-purpose power.'],
    [10, 72, 12.7, 20, .07, .15, 'Practically a twin of the XW 10.'],
    [8, 72, 9.9, 20, .07, .15, 'A good Moon power.'],
    [6, 72, 7.6, 20, .07, .15, 'High power for steady nights.'],
    [4.5, 72, 5.6, 20, .07, .16, 'Near the practical limit here.']] },
  { id: 'nag', name: 'Tele Vue Nagler', chip: 'Nagler', w: 0, note: 'Small and 82 degrees wide, but your eye has to sit close.', list: [
    [13, 82, 17.6, 12, .12, .24, 'A very big window from a small eyepiece.'],
    [9, 82, 12.4, 12, .1, .24, 'The same true field as the XW 10, magnified more.'],
    [7, 82, 9.7, 12, .1, .24, 'Immersive high power.'],
    [5, 82, 7, 12, .1, .25, 'High power with room to look around.']] },
  { id: 'eth', name: 'Tele Vue Ethos', chip: 'Ethos', w: 0, note: 'A hundred degrees. You have to turn your head to see the edge. Large and heavy as a pair.', list: [
    [13, 100, 22.3, 15, .14, .24, 'The spacewalk view, and bright too.'],
    [10, 100, 17.7, 15, .12, .24, 'The same power as the XW 10 with twice the area.'],
    [8, 100, 13.9, 15, .11, .24, 'Closer in than the XW 10, yet it shows more.'],
    [6, 100, 10.4, 15, .11, .25, 'High power that still feels endless.']] },
  { id: 'delite', name: 'Tele Vue DeLite', chip: 'DeLite', w: 48, note: 'Slim and sharp to the edge. Easy to fit side by side.', list: [
    [18.2, 62, 19.1, 20, .1, .28, 'Bright, tidy and small.'],
    [15, 62, 16, 20, .08, .26, 'The best behaved of the range near the Moon.'],
    [11, 62, 11.7, 20, .07, .3, 'Sharp across, with a smaller window than the XW.'],
    [9, 62, 9.6, 20, .07, .34, 'A little more glow when a bright light sits at the edge.'],
    [7, 62, 7.5, 20, .07, .32, 'Crisp and easy to hold.'],
    [5, 62, 5.3, 20, .07, .34, 'High power that owners find easy on the eye.']] },
  { id: 'uff', name: 'APM Ultra Flat', chip: 'APM UFF', w: 0, note: 'Flat fields at a fair price, and light in the hand.', list: [
    [24, 65, 0, 29, .18, .28, 'About the widest view these binoculars give.'],
    [18, 65, 0, 20, .16, .28, 'Wide and even.'],
    [15, 65, 0, 16, .16, .3, 'A useful middle power.'],
    [10, 60, 0, 16, .15, .3, 'The XW 10\u2019s power with a smaller window.']] },
  { id: 'pan', name: 'Panoptic and Pl\u00f6ssl', chip: 'Panoptic, Pl\u00f6ssl', w: 0, note: 'Tele Vue classics. The Panoptic goes as wide as this barrel size allows.', list: [
    [24, 68, 27, 15, .2, .24, 'Panoptic. The largest true field a 1.25 inch barrel can show.', 'Pan 24'],
    [32, 50, 27, 22, .3, .16, 'Pl\u00f6ssl. Same true field as the Panoptic, but it looks smaller and paler.', 'Pl\u00f6ssl 32'],
    [20, 50, 17.1, 14, .34, .15, 'Pl\u00f6ssl. Clean light, narrow window.', 'Pl\u00f6ssl 20'],
    [11, 50, 9.1, 8, .32, .15, 'Pl\u00f6ssl. Your lashes almost touch the glass.', 'Pl\u00f6ssl 11']] },
  { id: 'zoom', name: 'Baader Zoom', w: 55, note: 'The Hyperion Mark IV, one eyepiece from 8 to 24 mm. The window shrinks as you zoom out.', list: [
    [24, 48, 0, 16, .26, .34, 'Bright, but like looking down a tube.'],
    [20, 53, 0, 16.7, .24, .34, 'Still narrow, with some edge colour.'],
    [16, 58, 0, 17.4, .2, .34, 'Opening up.'],
    [12, 63, 0, 18.2, .14, .34, 'Now it feels like a proper wide eyepiece.'],
    [8, 68, 0, 19, .12, .34, 'The zoom at its best.']] },
  { id: 'stock', name: 'Sky Rover UF', w: 0, note: 'The 18 mm pair that comes in the box.', list: [
    [18, 65, 0, 0, .2, .34, 'Easy, bright and wide. The view most owners start from.']] },
  { id: 'svb', name: 'Svbony 68\u00b0', chip: 'Svbony', w: 0, note: 'The budget pick. The 9 is the good one, and the longer ones struggle at f/5.7.', list: [
    [20, 68, 0, 0, .75, .5, 'Stars near the edge turn into little seagulls.'],
    [15, 66, 0, 0, .95, .66, 'The weak one: soft edges and reflections.'],
    [9, 70, 0, 0, .2, .46, 'Surprisingly sharp to the edge for the money.'],
    [6, 64, 0, 0, .16, .72, 'Sharp, but bright lights throw ghosts and the eye position is fussy.']] }
];
const EP = {};
for (const f of FAMILIES) f.eps = f.list.map(([fl, af, fs, er, edge, glare, note, label]) => {
  const mag = SCOPE.fl / fl, id = f.id + '-' + fl;
  return EP[id] = { id, fam: f, fl, af, fs, er, edge, glare, note, label: label || fl + ' mm',
    name: label ? 'Tele Vue ' + label.replace('Pan 24', 'Panoptic 24') : f.name + ' ' + fl, mag,
    tf: fs ? fs / SCOPE.fl * 57.2958 : af / mag, exit: SCOPE.ap / mag };
});
