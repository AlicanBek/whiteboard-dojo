"""Builds the templates that Mermaid can't draw well (mind maps, timelines, Venn
diagrams, wireframes) as Excalidraw element skeletons, and writes them into
src/templates.json. Run from whiteboard-app/: python3 scripts/skeleton_templates.py
"""
import json
import math
from pathlib import Path

TEMPLATES = Path(__file__).resolve().parent.parent / "src" / "templates.json"

PALETTE = {
    "brand": ("#fde8e8", "#e32727"),
    "step": ("#e8efff", "#3b6ee0"),
    "ask": ("#fff4d6", "#c98a00"),
    "done": ("#e3f5ea", "#2f9e5a"),
    "idea": ("#f1e9ff", "#7c4dff"),
    "muted": ("#f4f4f5", "#71717a"),
}
INK = "#1e1e1e"
GREY = "#868e96"


class Builder:
    def __init__(self):
        self.els = []
        self.n = 0

    def _id(self, prefix):
        self.n += 1
        return f"{prefix}{self.n}"

    def shape(self, kind, cx, cy, w, h, text="", color="muted", size=20, rounded=True, fill=True, opacity=100, stroke_width=2):
        bg, stroke = PALETTE[color]
        el = {
            "type": kind,
            "id": self._id(kind[0]),
            "x": round(cx - w / 2),
            "y": round(cy - h / 2),
            "width": w,
            "height": h,
            "strokeColor": stroke,
            "backgroundColor": bg if fill else "transparent",
            "fillStyle": "solid",
            "strokeWidth": stroke_width,
            "opacity": opacity,
        }
        if kind == "rectangle" and rounded:
            el["roundness"] = {"type": 3}
        if text:
            el["label"] = {"text": text, "fontSize": size, "strokeColor": INK}
        self.els.append(el)
        el["_c"] = (cx, cy, w, h, kind)
        return el

    def text(self, x, y, text, size=20, color=INK, align="left"):
        el = {"type": "text", "id": self._id("t"), "x": round(x), "y": round(y), "text": text, "fontSize": size, "strokeColor": color, "textAlign": align}
        self.els.append(el)
        return el

    def line(self, x1, y1, x2, y2, color=GREY, width=2, kind="line", dashed=False):
        el = {
            "type": kind,
            "id": self._id("l"),
            "x": round(x1),
            "y": round(y1),
            "points": [[0, 0], [round(x2 - x1), round(y2 - y1)]],
            "strokeColor": color,
            "strokeWidth": width,
        }
        if dashed:
            el["strokeStyle"] = "dashed"
        if kind == "arrow":
            el["endArrowhead"] = None
        self.els.append(el)
        return el

    @staticmethod
    def _edge(shape, tx, ty, gap=4):
        """Point on the shape's outline in the direction of (tx, ty)."""
        cx, cy, w, h, kind = shape["_c"]
        dx, dy = tx - cx, ty - cy
        if dx == 0 and dy == 0:
            return cx, cy
        if kind == "ellipse":
            a, b = w / 2 + gap, h / 2 + gap
            t = 1 / math.sqrt((dx / a) ** 2 + (dy / b) ** 2)
        else:
            a, b = w / 2 + gap, h / 2 + gap
            t = min(a / abs(dx) if dx else math.inf, b / abs(dy) if dy else math.inf)
        return cx + dx * t, cy + dy * t

    def connect(self, s1, s2, color=GREY):
        """A plain connector that stays attached to both shapes."""
        c1, c2 = s1["_c"], s2["_c"]
        x1, y1 = self._edge(s1, c2[0], c2[1])
        x2, y2 = self._edge(s2, c1[0], c1[1])
        el = self.line(x1, y1, x2, y2, color=color, kind="arrow")
        el["start"] = {"id": s1["id"]}
        el["end"] = {"id": s2["id"]}
        return el

    def out(self):
        for el in self.els:
            el.pop("_c", None)
        return self.els


def mind_map():
    b = Builder()
    center = b.shape("ellipse", 0, 0, 280, 120, "Launch a podcast", "brand", size=24)
    branches = [
        ("Topic", "step", ["Who is it for?", "One-line pitch"]),
        ("Guests", "idea", ["Dream list", "Friends first"]),
        ("Gear", "muted", ["Microphone", "Quiet room"]),
        ("Schedule", "done", ["Every Tuesday", "30 minutes"]),
        ("Promotion", "ask", ["Short clips", "Newsletter"]),
        ("Budget", "brand", ["Hosting", "Editing"]),
    ]
    for i, (name, color, leaves) in enumerate(branches):
        ang = math.radians(-90 + i * 60)
        bx, by = 360 * math.cos(ang), 250 * math.sin(ang)
        node = b.shape("rectangle", bx, by, 170, 64, name, color, size=22)
        b.connect(center, node, PALETTE[color][1])
        for j, leaf in enumerate(leaves):
            la = ang + math.radians(-16 if j == 0 else 16)
            lx, ly = 640 * math.cos(la), 450 * math.sin(la)
            leaf_el = b.shape("rectangle", lx, ly, 170, 50, leaf, color, size=17, fill=False, stroke_width=1)
            b.connect(node, leaf_el, PALETTE[color][1])
    return b.out()


def timeline():
    b = Builder()
    steps = [
        ("January", "Kickoff", "brand"),
        ("February", "Research", "idea"),
        ("March", "Design", "step"),
        ("April", "Build", "step"),
        ("May", "Beta", "ask"),
        ("June", "Launch", "done"),
    ]
    gap = 250
    total = gap * (len(steps) - 1)
    b.line(-60, 0, total + 60, 0, color=INK, width=4, kind="arrow")["endArrowhead"] = "triangle"
    for i, (month, event, color) in enumerate(steps):
        x = i * gap
        dot = b.shape("ellipse", x, 0, 26, 26, "", color)
        up = i % 2 == 0
        cy = -130 if up else 130
        card = b.shape("rectangle", x, cy, 190, 80, f"{event}\n{month}", color, size=20)
        b.connect(dot, card, PALETTE[color][1])
    b.text(-60, -260, "Project timeline", size=32)
    return b.out()


def roadmap():
    b = Builder()
    qw, lane_h = 300, 120
    quarters = ["Q1", "Q2", "Q3", "Q4"]
    lanes = [
        ("Product", [(0.0, 1.4, "Discovery", "idea"), (1.5, 3.2, "Build v2", "step"), (3.3, 4.0, "Launch", "done")]),
        ("Design", [(0.2, 1.8, "Research and flows", "idea"), (1.9, 3.0, "UI polish", "step")]),
        ("Marketing", [(1.0, 2.4, "Waitlist", "ask"), (2.6, 4.0, "Launch campaign", "brand")]),
    ]
    left = 0
    width = qw * len(quarters)
    b.text(-200, -150, "Product roadmap", size=32)
    for i, q in enumerate(quarters):
        x = left + i * qw
        b.text(x + qw / 2 - 14, -80, q, size=22, color=GREY)
        b.line(x, -40, x, len(lanes) * lane_h, color="#dee2e6", width=1)
    b.line(left + width, -40, left + width, len(lanes) * lane_h, color="#dee2e6", width=1)
    b.line(-200, -40, left + width, -40, color=INK, width=2)
    for r, (name, bars) in enumerate(lanes):
        cy = r * lane_h + lane_h / 2
        b.text(-200, cy - 14, name, size=22)
        if r:
            b.line(-200, r * lane_h, left + width, r * lane_h, color="#dee2e6", width=1)
        for start, end, label, color in bars:
            w = (end - start) * qw - 12
            b.shape("rectangle", left + start * qw + 6 + w / 2, cy, w, 64, label, color, size=18)
    return b.out()


def venn_two():
    b = Builder()
    b.shape("ellipse", -150, 0, 460, 400, "", "step", opacity=55)
    b.shape("ellipse", 150, 0, 460, 400, "", "brand", opacity=55)
    b.text(-330, -250, "Coffee", size=32, color=PALETTE["step"][1])
    b.text(240, -250, "Tea", size=32, color=PALETTE["brand"][1])
    b.text(-300, -40, "Strong kick\nLatte art\nCafé culture", size=20)
    b.text(200, -40, "Many flavors\nCalm energy\nTea time", size=20)
    b.text(-48, -40, "Warm\nMorning\nritual", size=20, align="center")
    b.text(-220, 230, "Swap in your own two things and sort the differences.", size=18, color=GREY)
    return b.out()


def venn_three():
    b = Builder()
    r = 420
    b.shape("ellipse", 0, -130, r, r, "", "done", opacity=50)
    b.shape("ellipse", -140, 110, r, r, "", "step", opacity=50)
    b.shape("ellipse", 140, 110, r, r, "", "brand", opacity=50)
    b.text(-80, -380, "What I'm good at", size=24, color=PALETTE["done"][1])
    b.text(-470, 330, "What I love doing", size=24, color=PALETTE["step"][1])
    b.text(220, 330, "What people pay for", size=24, color=PALETTE["brand"][1])
    b.text(-60, -230, "Writing\nTeaching", size=18, align="center")
    b.text(-300, 130, "Cooking\nTravel", size=18)
    b.text(230, 130, "Data work\nSales", size=18)
    b.text(-55, 20, "Your sweet\nspot", size=22, align="center")
    return b.out()


def wireframe_landing():
    b = Builder()
    W, H = 960, 640
    b.shape("rectangle", 0, 0, W, H, "", "muted", fill=False, rounded=False)
    left, top = -W / 2, -H / 2
    b.line(left, top + 40, left + W, top + 40, color=GREY, width=1)
    for i in range(3):
        b.shape("ellipse", left + 24 + i * 22, top + 20, 12, 12, "", "muted")
    # nav
    b.shape("rectangle", left + 80, top + 80, 100, 36, "Logo", "muted", size=16)
    for i, link in enumerate(["Product", "Pricing", "About"]):
        b.text(left + 520 + i * 100, top + 68, link, size=18, color=GREY)
    b.shape("rectangle", left + 880, top + 80, 110, 40, "Sign up", "brand", size=16)
    # hero
    b.text(left + 50, top + 150, "A headline that says\nwhat you do", size=36)
    b.text(left + 50, top + 260, "One sentence on who it's for and why it helps.", size=18, color=GREY)
    b.shape("rectangle", left + 135, top + 330, 170, 50, "Get started", "brand", size=18)
    img = b.shape("rectangle", left + 720, top + 240, 360, 220, "", "muted", rounded=False)
    ix, iy = left + 540, top + 130
    b.line(ix, iy, ix + 360, iy + 220, color=GREY, width=1)
    b.line(ix + 360, iy, ix, iy + 220, color=GREY, width=1)
    # feature cards
    for i in range(3):
        cx = left + 175 + i * 305
        b.shape("rectangle", cx, top + 530, 270, 130, "", "muted", fill=False)
        b.shape("ellipse", cx - 95, top + 500, 40, 40, "", "step")
        b.text(cx - 60, top + 488, f"Feature {i + 1}", size=18)
        b.text(cx - 115, top + 540, "A short line about it", size=15, color=GREY)
    return b.out()


def wireframe_mobile():
    b = Builder()
    W, H = 320, 640
    b.shape("rectangle", 0, 0, W, H, "", "muted", fill=False)
    left, top = -W / 2, -H / 2
    b.text(left + 20, top + 14, "9:41", size=14, color=GREY)
    b.text(left + 20, top + 50, "Discover", size=28)
    b.shape("rectangle", 0, top + 120, 280, 40, "Search", "muted", size=16)
    for i in range(4):
        y = top + 190 + i * 90
        b.shape("ellipse", left + 50, y + 30, 50, 50, "", ["step", "idea", "done", "ask"][i])
        b.shape("rectangle", left + 180, y + 18, 170, 14, "", "muted", rounded=False)
        b.shape("rectangle", left + 160, y + 42, 130, 10, "", "muted", rounded=False)
        b.line(left + 20, y + 76, left + W - 20, y + 76, color="#dee2e6", width=1)
    b.line(left, top + H - 70, left + W, top + H - 70, color=GREY, width=1)
    for i, tab in enumerate(["Home", "Search", "Saved", "Profile"]):
        cx = left + 40 + i * 80
        b.shape("rectangle", cx, top + H - 46, 26, 26, "", "brand" if i == 0 else "muted")
        b.text(cx - 22, top + H - 28, tab, size=12, color=GREY)
    b.text(left + W + 40, top + 180, "Tap a row to open\nthe detail screen", size=16, color=GREY)
    return b.out()


def tutoring_lesson():
    b = Builder()
    b.text(0, 0, "Tutoring session", 36)
    b.text(0, 52, "Swap in your own topic. Paste a photo of the exercise anywhere on the board.", 18, GREY)
    top, h = 110, 520
    # Left: the plan
    b.shape("rectangle", 160, top + 65, 320, 130, "Today's goal\nSolve equations with\none unknown", "brand", size=20)
    b.shape("rectangle", 160, top + 230, 320, 160, "Warm-up\nx + 4 = 9\n3x = 12", "ask", size=20)
    b.shape("rectangle", 160, top + 425, 320, 190, "Remember\nWhatever you do to one side,\ndo to the other side too", "idea", size=20)
    # Middle: worked example
    b.shape("rectangle", 580, top + h / 2, 440, h, color="muted", fill=False)
    b.text(385, top + 20, "Worked example", 24)
    for i, (eq, why) in enumerate([("2x + 3 = 11", "Start here"), ("2x = 8", "Take away 3"), ("x = 4", "Divide by 2")]):
        y = top + 120 + i * 130
        step = b.shape("rectangle", 500, y, 220, 76, eq, "step", size=26)
        b.text(630, y - 12, why, 20, GREY)
        if i:
            b.connect(prev, step)
        prev = step
    b.text(385, top + 465, "Check: 2 x 4 + 3 = 11", 20, PALETTE["done"][1])
    # Right: the student's space
    b.shape("rectangle", 1060, top + h / 2, 480, h, color="done", fill=False)
    b.text(845, top + 20, "Your turn", 24)
    for i, eq in enumerate(["3x + 2 = 14", "5x - 4 = 21", "2(x + 1) = 10"]):
        y = top + 70 + i * 150
        b.text(845, y, f"{i + 1})  {eq}", 22)
        b.line(845, y + 132, 1275, y + 132, color="#ced4da", width=1)
    b.shape("rectangle", 650, top + h + 75, 1300, 90, "Homework and questions for next time", "muted", size=20)
    return b.out()


def class_answers():
    b = Builder()
    cols, rows, w, h, gap = 6, 5, 280, 200, 24
    total = cols * w + (cols - 1) * gap
    b.text(0, 0, "Class answer board", 36)
    b.text(0, 52, "Find your number, write your name and answer inside your box.", 20, GREY)
    b.shape("rectangle", total / 2, 150, total, 90, "Question: what is 3/4 of 20? Show how you got there.", "brand", size=28)
    colors = ["step", "ask", "done", "idea", "muted"]
    for r in range(rows):
        for c in range(cols):
            x, y = c * (w + gap), 225 + r * (h + gap)
            b.shape("rectangle", x + w / 2, y + h / 2, w, h, color=colors[r], fill=False)
            b.text(x + 14, y + 10, str(r * cols + c + 1), 20, PALETTE[colors[r]][1])
    return b.out()


LIGHT = "#ced4da"


def _lock(*els):
    """Background pieces people draw over shouldn't move when a pen or finger touches them."""
    for el in els:
        el["locked"] = True


def _num(b, cx, y, label, size=16, color=GREY):
    """A short number roughly centred on cx (text has no anchor, so estimate its width)."""
    width = sum(0.36 if ch in "-/" else 0.58 for ch in label) * size
    return b.text(cx - width / 2, y, label, size, color)


def _head(b, title, hint):
    b.text(0, 0, title, 36)
    b.text(0, 52, hint, 18, GREY)


def coordinate_plane():
    b = Builder()
    _head(b, "Coordinate plane", "Plot points, draw lines and read them together. Delete the example when you start.")
    u, n = 30, 10
    ox, oy = 40 + n * u, 130 + n * u  # the origin
    px = lambda x: ox + x * u
    py = lambda y: oy - y * u
    for i in range(-n, n + 1):
        if i == 0:
            continue
        _lock(b.line(px(i), py(-n), px(i), py(n), color=LIGHT, width=1), b.line(px(-n), py(i), px(n), py(i), color=LIGHT, width=1))
    xa = b.line(px(-n) - 14, oy, px(n) + 22, oy, color=INK, width=2, kind="arrow")
    ya = b.line(ox, py(-n) + 14, ox, py(n) - 22, color=INK, width=2, kind="arrow")
    xa["endArrowhead"] = ya["endArrowhead"] = "triangle"
    _lock(xa, ya, b.text(px(n) + 30, oy - 13, "x", 20), b.text(ox - 6, py(n) - 54, "y", 20))
    for i in range(-n, n + 1, 2):
        if i == 0:
            continue
        _lock(_num(b, px(i), oy + 6, str(i), 14), _num(b, ox - 16, py(i) - 9, str(i), 14))
    _lock(_num(b, ox - 12, oy + 6, "0", 14))
    # The example: a line and two points on it.
    blue, red = PALETTE["step"][1], PALETTE["brand"][1]
    b.line(px(-9), py(-7), px(8), py(10), color=blue, width=2)
    b.text(px(1.6), py(9.7), "y = x + 2", 20, blue)
    for name, x, y in [("A", 3, 5), ("B", -4, -2)]:
        b.shape("ellipse", px(x), py(y), 14, 14, "", "brand")
        b.text(px(x) + 14, py(y) - 2, f"{name} ({x}, {y})", 18, red)
    # Right: tasks and room to work.
    left, w = 720, 580
    b.shape("rectangle", left + w / 2, 240, w, 220, color="ask", fill=False)
    b.text(left + 24, 148, "Try it", 24)
    for i, task in enumerate(["Plot C (-6, 3) and D (4, -5)", "Draw the line y = 2x - 1", "Where does it cross y = x + 2?"]):
        b.text(left + 24, 200 + i * 44, f"{i + 1})  {task}", 20)
    b.shape("rectangle", left + w / 2, 550, w, 360, color="done", fill=False)
    b.text(left + 24, 388, "Work it out here", 24)
    return b.out()


def number_line():
    b = Builder()
    _head(b, "Number line and fractions", "Jump along the line, then slide the bars next to each other to compare fractions.")
    u, x0, y = 60, 50, 210
    px = lambda v: x0 + (v + 10) * u
    axis = b.line(px(-10) - 30, y, px(10) + 30, y, color=INK, width=2, kind="arrow")
    axis["endArrowhead"] = axis["startArrowhead"] = "triangle"
    _lock(axis)
    for v in range(-10, 11):
        big = v % 5 == 0
        _lock(b.line(px(v), y - (14 if big else 9), px(v), y + (14 if big else 9), color=INK, width=2 if big else 1))
        _lock(_num(b, px(v) - (3 if v < 0 else 0), y + 22, str(v), 18, INK if big else GREY))
    blue = PALETTE["step"][1]
    jump = b.line(px(2), y - 44, px(7), y - 44, color=blue, width=2, kind="arrow")
    jump["endArrowhead"] = "triangle"
    b.text(px(3.6), y - 82, "2 + 5 = 7", 20, blue)
    # Fraction wall: every bar is a loose piece.
    top, h, total = 330, 54, 1200
    for r, (parts, color) in enumerate([(1, "brand"), (2, "step"), (3, "ask"), (4, "done"), (6, "idea"), (8, "muted")]):
        w = total / parts
        for i in range(parts):
            b.shape("rectangle", x0 + i * w + w / 2, top + r * (h + 8) + h / 2, w - 6, h, "1" if parts == 1 else f"1/{parts}", color, size=20)
    b.shape("rectangle", x0 + total / 2, top + 6 * (h + 8) + 50, total, 70, "Which is bigger, 2/3 or 3/4? Slide the bars to show it.", "muted", size=20, fill=False)
    return b.out()


def vocabulary_lesson():
    b = Builder()
    _head(b, "Vocabulary lesson", "Five new words. Fill in the meanings together, then the student writes the last column.")
    cols = [("Word", 220), ("Meaning", 320), ("Example", 380), ("Your sentence", 380)]
    rows = [
        ("curious", "wanting to know more", "She is curious about space."),
        ("borrow", "", "Can I borrow your pen?"),
        ("journey", "", "The journey took two days."),
        ("improve", "", ""),
        ("weather", "", ""),
    ]
    top, hh, rh = 110, 56, 92
    x = 0
    for c, (name, w) in enumerate(cols):
        b.shape("rectangle", x + w / 2, top + hh / 2, w, hh, name, "done" if c == 3 else "step", size=20, rounded=False)
        for r, row in enumerate(rows):
            cy = top + hh + r * rh + rh / 2
            text = row[c] if c < 3 else ""
            b.shape("rectangle", x + w / 2, cy, w, rh, text, "brand" if c == 0 else "muted", size=24 if c == 0 else 18, rounded=False, fill=c == 0, stroke_width=1)
        x += w
    b.shape("rectangle", 650, top + hh + 5 * rh + 65, 1300, 80, "Review: cover the meanings and say each word in a new sentence", "idea", size=20)
    return b.out()


def frayer_model():
    b = Builder()
    _head(b, "Frayer model", "One word or idea in the middle, four ways to understand it.")
    w, h, gap, top = 640, 290, 20, 110
    boxes = [
        ("Definition", "step", "A flat shape with three\nstraight sides"),
        ("Characteristics", "idea", "3 sides and 3 corners\nThe angles add up to 180°"),
        ("Examples", "done", "A slice of pizza\nA road sign\nA sail"),
        ("Non-examples", "brand", "A square\nA circle\nA cube"),
    ]
    for i, (name, color, body) in enumerate(boxes):
        col, row = i % 2, i // 2
        x, y = col * (w + gap), top + row * (h + gap)
        b.shape("rectangle", x + w / 2, y + h / 2, w, h, color=color, fill=False)
        # Keep clear of the word in the middle.
        tx = x + 28
        ty = y + 24 if row == 0 else y + 80
        b.text(tx, ty, name, 24, PALETTE[color][1])
        b.text(tx, ty + 48, body, 20)
    b.shape("ellipse", w + gap / 2, top + h + gap / 2, 280, 110, "Triangle", "ask", size=28)
    return b.out()


def kwl_chart():
    b = Builder()
    _head(b, "KWL chart", "Fill in K and W before the lesson. Come back to L at the end.")
    b.shape("rectangle", 650, 150, 1300, 70, "Topic: the water cycle", "brand", size=26)
    w, gap, top, hh, bh = 420, 20, 205, 90, 410
    cols = [
        ("K\nWhat I know", "step", ["Rain comes from clouds", "Water can turn into steam"]),
        ("W\nWhat I want to know", "ask", ["Why is the sea salty?", "Where does the rain go?"]),
        ("L\nWhat I learned", "done", []),
    ]
    for i, (name, color, notes) in enumerate(cols):
        x = i * (w + gap)
        b.shape("rectangle", x + w / 2, top + hh / 2, w, hh, name, color, size=22)
        b.shape("rectangle", x + w / 2, top + hh + 10 + bh / 2, w, bh, color=color, fill=False)
        for j, note in enumerate(notes):
            b.shape("rectangle", x + 30 + 180 + j * 0, top + hh + 40 + 45 + j * 110, 360, 90, note, color, size=18, stroke_width=1)
    b.text(2 * (w + gap) + 30, top + hh + 40, "Fill this in at the end", 18, GREY)
    return b.out()


def cornell_notes():
    b = Builder()
    _head(b, "Cornell notes", "Notes on the right, questions on the left, a short summary at the bottom.")
    top = 110
    b.shape("rectangle", 650, top + 30, 1300, 60, color="muted")
    b.text(24, top + 17, "Topic:", 20)
    b.text(900, top + 17, "Date:", 20)
    lw, rw, h, y = 380, 900, 400, top + 80
    b.shape("rectangle", lw / 2, y + h / 2, lw, h, color="idea", fill=False)
    b.text(24, y + 18, "Cues and questions", 24, PALETTE["idea"][1])
    b.text(24, y + 70, "What is the main idea?\nKey words\nQuestions to test yourself", 18, GREY)
    b.shape("rectangle", lw + 20 + rw / 2, y + h / 2, rw, h, color="step", fill=False)
    b.text(lw + 44, y + 18, "Notes", 24, PALETTE["step"][1])
    b.text(lw + 44, y + 70, "Write short notes during the lesson.\nUse your own words, sketches and arrows.", 18, GREY)
    sy = y + h + 20
    b.shape("rectangle", 650, sy + 65, 1300, 130, color="done", fill=False)
    b.text(24, sy + 18, "Summary", 24, PALETTE["done"][1])
    b.text(24, sy + 66, "After the lesson: two or three sentences that sum it up.", 18, GREY)
    return b.out()


def lesson_plan():
    b = Builder()
    _head(b, "Lesson plan", "A 50-minute lesson in five steps. Change the minutes and the steps to fit yours.")
    top = 110
    for i, (text, color) in enumerate([
        ("Goal\nAdd fractions with the\nsame denominator", "brand"),
        ("Materials\nFraction bars\nWorksheet", "muted"),
        ("Homework\nPage 42, questions 1 to 6", "idea"),
    ]):
        b.shape("rectangle", i * 440 + 210, top + 60, 420, 120, text, color, size=20)
    steps = [
        ("5 min", "Warm-up", "Quick quiz on the last lesson", "ask"),
        ("15 min", "New idea", "Show two examples on the board", "brand"),
        ("15 min", "Practice together", "Solve three problems as a class", "step"),
        ("10 min", "On your own", "Everyone solves two alone", "done"),
        ("5 min", "Wrap-up", "One thing you learned today", "idea"),
    ]
    rh, gap, y0 = 82, 12, top + 145
    for i, (mins, name, what, color) in enumerate(steps):
        cy = y0 + i * (rh + gap) + rh / 2
        b.shape("rectangle", 70, cy, 140, rh, mins, "muted", size=22)
        b.shape("rectangle", 320, cy, 320, rh, name, color, size=22)
        b.shape("rectangle", 900, cy, 800, rh, what, color, size=20, fill=False)
    return b.out()


def study_planner():
    b = Builder()
    _head(b, "Weekly study plan", "Pick what to study each day and delete a card when it's done.")
    days = [
        ("Monday", "step", "Maths\nChapter 3"),
        ("Tuesday", "idea", "English\n20 new words"),
        ("Wednesday", "ask", "Science\nLab report"),
        ("Thursday", "step", "Maths\nPractice test"),
        ("Friday", "done", "History\nPages 40 to 55"),
        ("Saturday", "muted", "Review the week"),
        ("Sunday", "muted", "Rest"),
    ]
    w, gap, top, hh, bh = 176, 11, 110, 54, 330
    for i, (day, color, task) in enumerate(days):
        cx = i * (w + gap) + w / 2
        b.shape("rectangle", cx, top + hh / 2, w, hh, day, color, size=18)
        b.shape("rectangle", cx, top + hh + 8 + bh / 2, w, bh, color=color, fill=False)
        b.shape("rectangle", cx, top + hh + 8 + 14 + 36, w - 20, 72, task, color, size=17, stroke_width=1)
    y = top + hh + 8 + bh + 20
    b.shape("rectangle", 320, y + 55, 640, 110, "This week's goal\nFinish chapter 3 and learn 20 words", "brand", size=20)
    b.shape("rectangle", 979, y + 55, 640, 110, "Tests and deadlines\nMaths test on Friday", "ask", size=20)
    return b.out()


NEW_GROUPS = [
    {
        "group": "Teaching",
        "items": [
            {"slug": "tutoring-lesson", "title": "Tutoring session", "description": "A goal, a worked example and space for the student to try.", "skeleton": tutoring_lesson()},
            {"slug": "class-answers", "title": "Class answer board", "description": "One question and 30 numbered boxes, one per student.", "skeleton": class_answers()},
            {"slug": "coordinate-plane", "title": "Coordinate plane", "description": "A grid from -10 to 10 that stays put while you plot points and lines.", "skeleton": coordinate_plane()},
            {"slug": "number-line", "title": "Number line and fractions", "description": "A number line from -10 to 10 and fraction bars you can slide around.", "skeleton": number_line()},
            {"slug": "vocabulary-lesson", "title": "Vocabulary lesson", "description": "Five words with meaning, example and a sentence from the student.", "skeleton": vocabulary_lesson()},
            {"slug": "frayer-model", "title": "Frayer model", "description": "Definition, characteristics, examples and non-examples of one idea.", "skeleton": frayer_model()},
            {"slug": "kwl-chart", "title": "KWL chart", "description": "What we know, what we want to know and what we learned.", "skeleton": kwl_chart()},
            {"slug": "cornell-notes", "title": "Cornell notes", "description": "Cues on the left, notes on the right, a summary at the bottom.", "skeleton": cornell_notes()},
            {"slug": "lesson-plan", "title": "Lesson plan", "description": "Goal, materials and a 50-minute lesson in five timed steps.", "skeleton": lesson_plan()},
            {"slug": "study-planner", "title": "Weekly study plan", "description": "Seven days, one card per study session, goals and deadlines below.", "skeleton": study_planner()},
        ],
    },
    {
        "group": "Maps and diagrams",
        "items": [
            {"slug": "mind-map", "title": "Mind map", "description": "A central idea with six branches and room to grow.", "skeleton": mind_map()},
            {"slug": "timeline", "title": "Project timeline", "description": "Six months from kickoff to launch, one card per milestone.", "skeleton": timeline()},
            {"slug": "roadmap", "title": "Horizontal roadmap", "description": "Four quarters across, one lane per team, bars for each piece of work.", "skeleton": roadmap()},
            {"slug": "venn-two", "title": "Venn diagram: two circles", "description": "Compare two things and what they share.", "skeleton": venn_two()},
            {"slug": "venn-three", "title": "Venn diagram: three circles", "description": "Find the sweet spot where three things overlap.", "skeleton": venn_three()},
        ],
    },
    {
        "group": "Wireframes",
        "items": [
            {"slug": "wireframe-landing", "title": "Landing page wireframe", "description": "Nav, hero, image and three feature cards.", "skeleton": wireframe_landing()},
            {"slug": "wireframe-mobile", "title": "Mobile app wireframe", "description": "A list screen with search and a bottom tab bar.", "skeleton": wireframe_mobile()},
        ],
    },
]

groups = json.loads(TEMPLATES.read_text())
names = {g["group"] for g in NEW_GROUPS}
groups = [g for g in groups if g["group"] not in names]
# Put the new groups right after "Product and UX".
at = next((i + 1 for i, g in enumerate(groups) if g["group"] == "Product and UX"), 1)
groups[at:at] = NEW_GROUPS
# Most people use the board for lessons (in-board survey, January 2027), so those come first.
groups.sort(key=lambda g: g["group"] != "Teaching")
TEMPLATES.write_text(json.dumps(groups, indent=2, ensure_ascii=False) + "\n")
print("groups:", [g["group"] for g in groups])
