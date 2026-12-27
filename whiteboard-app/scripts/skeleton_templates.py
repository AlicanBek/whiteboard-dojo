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


NEW_GROUPS = [
    {
        "group": "Teaching",
        "items": [
            {"slug": "tutoring-lesson", "title": "Tutoring session", "description": "A goal, a worked example and space for the student to try.", "skeleton": tutoring_lesson()},
            {"slug": "class-answers", "title": "Class answer board", "description": "One question and 30 numbered boxes, one per student.", "skeleton": class_answers()},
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
TEMPLATES.write_text(json.dumps(groups, indent=2, ensure_ascii=False) + "\n")
print("groups:", [g["group"] for g in groups])
