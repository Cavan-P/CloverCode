/** Python code behind Plotly, pygame and turtle in the browser. @module lib/pythonGraphics */
export const GRAPHICS_SETUP = String.raw`
import base64, io, sys, time

def _show_plotly(figure, *args, **kwargs):
    import plotly.io
    _emit("html", plotly.io.to_html(figure, include_plotlyjs="cdn"))

_last_frame = 0
def _send_frame(force=False):
    global _last_frame
    import pygame
    surface = pygame.display.get_surface() if pygame.display.get_init() else None
    if surface is None or (not force and time.time() - _last_frame < 0.05):
        return
    _last_frame = time.time()
    buffer = io.BytesIO()
    pygame.image.save(surface, buffer, "frame.png")
    _emit("frame", base64.b64encode(buffer.getvalue()).decode())

# The browser build of pygame has no display in a worker, so the "screen" is
# an ordinary surface and each flip() is sent to the page as a picture.
_screen = None

def _patch_pygame():
    global _screen
    import pygame
    _screen = None

    def set_mode(size=(600, 400), *args, **kwargs):
        global _screen
        _screen = pygame.Surface(size if size != (0, 0) else (600, 400))
        return _screen

    def init():
        pygame.font.init()
        return (1, 0)

    def nothing(*args, **kwargs):
        return None

    pygame.init = init
    pygame.display.init = pygame.display.set_caption = pygame.display.set_icon = nothing
    pygame.display.set_mode = set_mode
    pygame.display.get_surface = lambda: _screen
    pygame.display.get_init = lambda: _screen is not None
    import json
    held, queue, mouse = set(), [], {"pos": (0, 0), "down": False}
    names = {"ArrowLeft": pygame.K_LEFT, "ArrowRight": pygame.K_RIGHT,
             "ArrowUp": pygame.K_UP, "ArrowDown": pygame.K_DOWN, " ": pygame.K_SPACE,
             "Enter": pygame.K_RETURN, "Escape": pygame.K_ESCAPE,
             "Backspace": pygame.K_BACKSPACE, "Shift": pygame.K_LSHIFT,
             "Control": pygame.K_LCTRL}

    def read():
        for e in json.loads(_events()):
            kind = e["kind"]
            if kind in ("keydown", "keyup"):
                name = e["key"]
                key = names.get(name) or (ord(name.lower()) if len(name) == 1 else 0)
                if kind == "keydown":
                    held.add(key)
                    kind_id = pygame.KEYDOWN
                else:
                    held.discard(key)
                    kind_id = pygame.KEYUP
                queue.append(pygame.event.Event(kind_id, key=key, mod=0,
                                                unicode=name if len(name) == 1 else ""))
            else:
                mouse["pos"] = (int(e["x"]), int(e["y"]))
                if kind == "pointermove":
                    queue.append(pygame.event.Event(pygame.MOUSEMOTION, pos=mouse["pos"]))
                else:
                    mouse["down"] = kind == "pointerdown"
                    kind_id = pygame.MOUSEBUTTONDOWN if mouse["down"] else pygame.MOUSEBUTTONUP
                    queue.append(pygame.event.Event(kind_id, pos=mouse["pos"], button=1))

    def get(*args, **kwargs):
        read()
        found = list(queue)
        queue.clear()
        return found

    class Keys:
        def __getitem__(self, key):
            return key in held

    def pressed():
        read()
        return Keys()

    def flip(*args):
        _send_frame()
        _wait(0)

    class Clock:
        last = time.time()
        rate = 0.0

        def tick(self, fps=0):
            rest = 1 / fps - (time.time() - self.last) if fps else 0
            _wait(max(0, rest * 1000))
            now = time.time()
            passed, self.last = now - self.last, now
            self.rate = 1 / passed if passed else 0.0
            return int(passed * 1000)

        tick_busy_loop = tick

        def get_fps(self):
            return self.rate

    pygame.display.flip = pygame.display.update = flip
    pygame.time.Clock = Clock
    pygame.time.delay = pygame.time.wait = _wait
    pygame.event.get = get
    pygame.event.pump = read
    pygame.event.poll = lambda: (read(), queue.pop(0) if queue else pygame.event.Event(pygame.NOEVENT))[1]
    pygame.key.get_pressed = pressed
    pygame.mouse.get_pos = lambda: mouse["pos"]
    pygame.mouse.get_pressed = lambda *args, **kwargs: (mouse["down"], False, False)

def _wait(ms):
    # Pausing lets key presses and answers reach Python.
    from pyodide.ffi import can_run_sync, run_sync
    if can_run_sync():
        run_sync(_pause(ms))
    elif ms:
        time.sleep(ms / 1000)

_real_input = None

def _live_input():
    global _real_input
    import builtins
    from pyodide.ffi import can_run_sync, run_sync
    _real_input = _real_input or builtins.input

    def ask(prompt=""):
        try:
            return _real_input(prompt)
        except EOFError:
            if not can_run_sync():
                raise
        sys.stdout.flush()
        reply = run_sync(_ask())
        print(reply)
        return reply

    builtins.input = ask

def _finish():
    turtle = sys.modules.get("turtle")
    if turtle is not None and hasattr(turtle, "_render"):
        _emit("svg", turtle._render())
    _send_figures()
`;

// A small turtle that draws the finished picture as SVG.
export const TURTLE_SOURCE = String.raw`
import math
from xml.sax.saxutils import escape

_items, _turtles = [], []
_screen = {"bg": "white", "mode": 1.0, "w": 600, "h": 600}

def _color(*c):
    if len(c) == 1:
        c = c[0]
    if isinstance(c, str):
        return c.replace(" ", "")
    scale = 255 / _screen["mode"]
    return "rgb(%d,%d,%d)" % tuple(v * scale for v in c)

class Turtle:
    def __init__(self, *args, **kwargs):
        self._pen, self._fill, self._size, self._down = "black", "black", 1, True
        self._x = self._y = self._h = 0.0
        self._path, self._visible = None, True
        _turtles.append(self)

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        if self._down:
            _items.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%s" stroke-linecap="round"/>'
                          % (self._x, -self._y, x, -y, self._pen, self._size))
        self._x, self._y = float(x), float(y)
        if self._path is not None:
            self._path.append("%.2f,%.2f" % (x, -y))

    def forward(self, d):
        a = math.radians(self._h)
        self.goto(self._x + d * math.cos(a), self._y + d * math.sin(a))
    def backward(self, d): self.forward(-d)
    def left(self, a): self._h = (self._h + a) % 360
    def right(self, a): self.left(-a)
    def setheading(self, a): self._h = a % 360
    def home(self):
        self.goto(0, 0)
        self._h = 0.0
    def setx(self, x): self.goto(x, self._y)
    def sety(self, y): self.goto(self._x, y)
    def circle(self, radius, extent=360, steps=None):
        steps = steps or max(4, int(abs(extent) / 6))
        turn = extent / steps * (1 if radius >= 0 else -1)
        length = 2 * abs(radius) * math.sin(math.radians(abs(turn) / 2))
        for _ in range(steps):
            self.left(turn / 2)
            self.forward(length)
            self.left(turn / 2)
    def penup(self): self._down = False
    def pendown(self): self._down = True
    def pensize(self, width=None):
        if width is None:
            return self._size
        self._size = width
    def pencolor(self, *c): self._pen = _color(*c)
    def fillcolor(self, *c): self._fill = _color(*c)
    def color(self, *c):
        if len(c) == 2:
            self.pencolor(c[0])
            self.fillcolor(c[1])
        else:
            self.pencolor(*c)
            self.fillcolor(*c)
    def begin_fill(self):
        self._start = len(_items)
        self._path = ["%.2f,%.2f" % (self._x, -self._y)]
    def end_fill(self):
        if self._path:
            _items.insert(self._start, '<polygon points="%s" fill="%s"/>' % (" ".join(self._path), self._fill))
        self._path = None
    def dot(self, size=None, *color):
        _items.append('<circle cx="%.2f" cy="%.2f" r="%s" fill="%s"/>' % (self._x, -self._y,
                      (size or max(self._size + 4, self._size * 2)) / 2, _color(*color) if color else self._pen))
    def write(self, text, move=False, align="left", font=("Arial", 8, "normal")):
        anchor = {"left": "start", "center": "middle", "right": "end"}[align]
        _items.append('<text x="%.2f" y="%.2f" fill="%s" font-family="%s" font-size="%s" text-anchor="%s">%s</text>'
                      % (self._x, -self._y, self._pen, font[0], font[1] * 1.33, anchor, escape(str(text))))
    def position(self): return (self._x, self._y)
    def xcor(self): return self._x
    def ycor(self): return self._y
    def heading(self): return self._h
    def distance(self, x, y=None):
        x, y = x if y is None else (x, y)
        return math.hypot(x - self._x, y - self._y)
    def towards(self, x, y=None):
        x, y = x if y is None else (x, y)
        return math.degrees(math.atan2(y - self._y, x - self._x)) % 360
    def hideturtle(self): self._visible = False
    def showturtle(self): self._visible = True
    def speed(self, *args): pass
    def shape(self, *args): pass
    def clear(self): _items.clear()
    def reset(self):
        _items.clear()
        _turtles.remove(self)
        self.__init__()
    fd, bk, back, lt, rt, seth = forward, backward, backward, left, right, setheading
    setpos = setposition = goto
    pos, pu, up, pd, down = position, penup, penup, pendown, pendown
    width, ht, st = pensize, hideturtle, showturtle

class _Screen:
    def bgcolor(self, *c): _screen["bg"] = _color(*c)
    def setup(self, width=600, height=600, *args):
        if width > 1 and height > 1:
            _screen.update(w=width, h=height)
    def colormode(self, mode): _screen["mode"] = float(mode)
    def title(self, *args): pass
    def tracer(self, *args): pass
    def update(self): pass
    def mainloop(self): pass
    def exitonclick(self): pass
    done = bye = mainloop

def Screen(): return _Screen()
_default = None

def __getattr__(name):
    global _default
    if hasattr(_Screen, name):
        return getattr(_Screen(), name)
    if hasattr(Turtle, name):
        _default = _default or Turtle()
        return getattr(_default, name)
    raise AttributeError("turtle." + name + " is not supported in CloverCode yet")

def _render():
    w, h = _screen["w"], _screen["h"]
    arrows = ['<path d="M8 0L-6 6L-6 -6Z" fill="%s" transform="translate(%.2f %.2f) rotate(%.2f)"/>'
              % (t._pen, t._x, -t._y, -t._h) for t in _turtles if t._visible]
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%d %d %d %d">'
            % (w, h, -w / 2, -h / 2, w, h)
            + '<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (-w / 2, -h / 2, w, h, _screen["bg"])
            + "".join(_items + arrows) + "</svg>")
`;
