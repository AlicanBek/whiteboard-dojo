// Ready-made pieces in the library panel, described the way templates are. They carry no
// words of their own, so there's nothing on the board to translate, except where a word is
// the point (a button, an input field). `text` gets its string from the language files.
const INK = "#1e1e1e";
const GRAY = "#868e96";
const LIGHT = "#dee2e6";
const BLUE = "#a5d8ff";

const box = (x, y, width, height, more) => ({ type: "rectangle", x, y, width, height, strokeColor: INK, strokeWidth: 2, ...more });
const round = { roundness: { type: 3 } };
const solid = (backgroundColor) => ({ backgroundColor, fillStyle: "solid" });
const circle = (x, y, size, more) => ({ ...box(x, y, size, size, more), type: "ellipse" });
const line = (points, more) => {
  const [[x, y]] = points;
  return { type: "line", x, y, points: points.map(([px, py]) => [px - x, py - y]), strokeColor: INK, strokeWidth: 2, ...more };
};
const arrow = (points, more) => ({ ...line(points, more), type: "arrow", endArrowhead: "arrow", startArrowhead: null, ...more });
// Text is placed by the middle of its box. Widths are measured again on the board.
const text = (value, x, y, fontSize = 16, strokeColor = INK) => ({
  type: "text", text: value, fontSize, strokeColor, textAlign: "center", x: x - (value.length * fontSize * 0.56) / 2, y: y - fontSize * 0.675,
});
const range = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const note = (color, edge) => [box(0, 0, 170, 170, { ...solid(color), strokeColor: edge, strokeWidth: 1 })];

const clock = () => {
  const at = (i, radius) => [100 + Math.sin((i * Math.PI) / 6) * radius, 100 - Math.cos((i * Math.PI) / 6) * radius];
  return [
    circle(0, 0, 200),
    ...range(12, (i) => text(String(i + 1), ...at(i + 1, 80), 18)),
    line([[100, 100], at(10, 44)], { strokeWidth: 4 }),
    line([[100, 100], at(2, 62)]),
    circle(95, 95, 10, solid(INK)),
  ];
};

const cylinder = () => {
  const curve = (from, to, y) => range(13, (i) => {
    const angle = Math.PI * (from + ((to - from) * i) / 12);
    return [70 - Math.cos(angle) * 70, y + Math.sin(angle) * 18];
  });
  return [
    line([...curve(0, 1, 122), [140, 18], ...curve(1, 2, 18), [0, 122]], solid("#ffffff")),
    line(curve(0, 1, 18)),
  ];
};

export const PIECE_GROUPS = [
  {
    name: "piecesNotes",
    items: [
      { name: "pieceNoteYellow", make: () => note("#ffec99", "#f2d44e") },
      { name: "pieceNotePink", make: () => note("#fcc2d7", "#f59cbb") },
      { name: "pieceNoteBlue", make: () => note(BLUE, "#74bdf2") },
      { name: "pieceNoteGreen", make: () => note("#b2f2bb", "#82d98f") },
      { name: "pieceBubble", make: () => [
        box(0, 0, 200, 110, { ...round, ...solid("#ffffff") }),
        line([[40, 109], [40, 142], [76, 109]], solid("#ffffff")),
        line([[42, 110], [74, 110]], { strokeColor: "#ffffff", strokeWidth: 4 }),
      ] },
      { name: "pieceChecklist", make: () => range(3, (i) => [
        box(0, i * 44, 24, 24, round),
        line([[40, i * 44 + 12], [190 - (i % 2) * 40, i * 44 + 12]], { strokeColor: GRAY }),
      ]).flat().concat(line([[5, 12], [11, 18], [20, 6]], { strokeColor: "#e32727" })) },
    ],
  },
  {
    name: "piecesDiagrams",
    items: [
      { name: "pieceStep", make: () => [box(0, 0, 180, 90, { ...round, ...solid("#e7f5ff"), strokeColor: "#1971c2" })] },
      { name: "pieceDecision", make: () => [{ ...box(0, 0, 190, 120, { ...solid("#fff3bf"), strokeColor: "#f08c00" }), type: "diamond" }] },
      { name: "pieceStart", make: () => [{ ...box(0, 0, 180, 84, { ...solid("#ebfbee"), strokeColor: "#2f9e44" }), type: "ellipse" }] },
      { name: "pieceFlow", keepApart: true, make: () => [
        box(0, 0, 130, 80, { ...round, id: "a" }),
        box(230, 0, 130, 80, { ...round, id: "b" }),
        { ...arrow([[134, 40], [226, 40]]), start: { id: "a" }, end: { id: "b" } },
      ] },
      { name: "pieceDatabase", make: cylinder },
      { name: "piecePerson", make: () => [
        circle(35, 0, 50),
        line([[0, 116], [6, 84], [30, 66], [60, 62], [90, 66], [114, 84], [120, 116], [0, 116]]),
      ] },
    ],
  },
  {
    name: "piecesLessons",
    items: [
      { name: "pieceAxes", make: () => [
        ...range(9, (i) => line([[i * 40, 0], [i * 40, 320]], { strokeColor: LIGHT, strokeWidth: 1 })),
        ...range(9, (i) => line([[0, i * 40], [320, i * 40]], { strokeColor: LIGHT, strokeWidth: 1 })),
        arrow([[-20, 160], [344, 160]]),
        arrow([[160, 340], [160, -24]]),
        text("x", 358, 160, 20),
        text("y", 160, -42, 20),
      ] },
      { name: "pieceNumberLine", make: () => [
        arrow([[-24, 0], [464, 0]], { startArrowhead: "arrow" }),
        ...range(11, (i) => line([[i * 44, -9], [i * 44, 9]])),
        ...range(11, (i) => text(String(i), i * 44, 28)),
      ] },
      { name: "pieceFractions", make: () => [2, 3, 4].flatMap((parts, row) => range(parts, (i) => (
        box((240 / parts) * i, row * 50, 240 / parts, 40, i ? {} : solid(BLUE))
      ))) },
      { name: "pieceTriangle", make: () => [
        line([[0, 0], [0, 150], [200, 150], [0, 0]]),
        line([[0, 130], [20, 130], [20, 150]]),
      ] },
      { name: "pieceTable", make: () => [
        box(0, 0, 300, 40, solid("#f1f3f5")),
        box(0, 0, 300, 160),
        ...[40, 80, 120].map((y) => line([[0, y], [300, y]])),
        ...[100, 200].map((x) => line([[x, 0], [x, 160]])),
      ] },
      { name: "pieceClock", make: clock },
    ],
  },
  {
    name: "piecesScreens",
    items: [
      { name: "pieceBrowser", make: () => [
        box(0, 0, 480, 320, { ...round, ...solid("#ffffff") }),
        line([[0, 44], [480, 44]]),
        ...range(3, (i) => circle(16 + i * 20, 16, 12, { ...solid(LIGHT), strokeColor: GRAY, strokeWidth: 1 })),
        box(92, 11, 300, 22, { ...round, strokeColor: GRAY, strokeWidth: 1 }),
      ] },
      { name: "piecePhone", make: () => [
        box(0, 0, 190, 390, { ...round, ...solid("#ffffff") }),
        line([[72, 18], [118, 18]], { strokeColor: GRAY, strokeWidth: 4 }),
        line([[62, 374], [128, 374]], { strokeColor: GRAY }),
      ] },
      { name: "pieceButton", make: (say) => [box(0, 0, 150, 48, { ...round, ...solid(INK), label: { text: say("pieceButton"), fontSize: 18, strokeColor: "#ffffff" } })] },
      { name: "pieceField", make: (say) => [box(0, 0, 240, 48, { ...round, strokeColor: GRAY, label: { text: say("pieceField"), fontSize: 18, strokeColor: GRAY, textAlign: "left" } })] },
      { name: "piecePicture", make: () => [
        box(0, 0, 200, 140, { ...solid("#f1f3f5"), strokeColor: GRAY }),
        circle(136, 24, 26, { strokeColor: GRAY }),
        line([[0, 116], [60, 56], [112, 108], [142, 82], [200, 134]], { strokeColor: GRAY }),
      ] },
      { name: "pieceMenuBar", make: () => [
        box(0, 0, 480, 52, solid("#ffffff")),
        circle(14, 14, 24, solid(LIGHT)),
        ...range(3, (i) => line([[270 + i * 66, 26], [312 + i * 66, 26]], { strokeColor: GRAY, strokeWidth: 4 })),
      ] },
    ],
  },
];

// Pieces made of several shapes move as one, except the ones meant to be pulled apart.
export function pieceSkeleton(piece, say) {
  const parts = piece.make(say);
  if (parts.length === 1 || piece.keepApart) return parts;
  return parts.map((part) => ({ ...part, groupIds: [piece.name] }));
}
