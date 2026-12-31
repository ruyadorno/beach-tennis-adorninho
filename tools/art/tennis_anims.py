"""What everybody does with a racket, as lists of poses. See figure.py for what a pose holds.

Every pose is in the body's own space: x is where he faces, y up, z toward his right hand, which is the
one with the racket. The same pose serves whoever has his back to us and whoever faces us (WAY in cast.py).
A racket is two directions: where it points, and where its face looks.
"""
import math

SH = (0.2, 23, 5.9)      # right shoulder
SL = (0.2, 23, -5.9)
UP, OUT = (0.1, 1, 0.15), (1, 0, 0)


def R(elbow, hand, point, look=OUT):
    return dict(near_arm=[SH, elbow, hand], racket=(point, look))


def L(elbow, hand):
    return dict(far_arm=[SL, elbow, hand])


WIDE = dict(near_foot=(1.6, 2.4, 0), far_foot=(-1.2, 2.4, 0), stance=5.0)
READY_R = R((2.6, 18.6, 11.0), (7.4, 19.6, 12.0), (0.4, 1, 0.3))
READY_L = L((3.5, 19.0, -8.6), (8.6, 20.0, -4.0))


def ready(i):
    """Knees bent, racket high in front, the free hand at its throat."""
    k = (0, -0.5, -0.9, -0.5)[i % 4]
    return dict(pitch=9, head_pitch=3, root=(-0.6, 11.4 + k), **WIDE, **READY_R, **READY_L)


STRIDE = [(6.6, 2.8, 14), (3.6, 2.4, 0), (-0.6, 2.4, 0), (-4.8, 3.2, -24), (-7.6, 6.4, -66), (-5.4, 8.2, -76), (0.4, 7.2, -34), (5.0, 5.0, 0)]


def run(i):
    a = math.sin(i / 8 * math.tau)
    return dict(pitch=13, head_pitch=4, root=(0, 12.8 + (0, -0.8, -0.2, 0.7)[i % 4]), near_foot=STRIDE[i % 8], far_foot=STRIDE[(i + 4) % 8],
                **R((1.0 - 3.0 * a, 18.6, 9.6), (5.0 - 5.0 * a, 19.6, 9.6), (0.6, 0.9, 0.3), (1, -0.4, 0)), **L((1.0 + 4.0 * a, 18.6, -8.6), (4.0 + 6.0 * a, 19.4, -7.0)))


def back(i):
    """Going back under a lob without taking his eyes off it."""
    p = STRIDE[(-i) % 8], STRIDE[(-i + 4) % 8]
    p = [(x * 0.62 - 0.6, 2.4 + (y - 2.4) * 0.7, a * 0.5) for x, y, a in p]
    return dict(pitch=-6, head_pitch=-4, head_tilt=0.22, root=(-0.4, 12.6 + (0, -0.5, 0, 0.5)[i % 4]), near_foot=p[0], far_foot=p[1],
                **R((-3.0, 23.0, 11.6), (-0.5, 28.0, 13.4), (-0.2, 1, 0.2)), **L((4.0, 26.0, -8.0), (7.0, 32.5, -8.6)))


def side(i, sg=1):
    """The shuffle: feet apart, together, apart, facing the net all the while."""
    st = (5.6, 3.6, 1.8, 3.6)[i % 4]
    lift = (0, 1.6, 0.4, 1.2)[i % 4]
    a, b = (2.4 + lift, 2.4) if (i % 4 < 2) == (sg > 0) else (2.4, 2.4 + lift)
    return dict(pitch=9, head_pitch=3, root=(-0.4, 11.6 + lift * 0.4), near_foot=(1.2, a, 0), far_foot=(-0.8, b, 0), stance=st, **READY_R, **READY_L)


def serve(i):
    """Toss, elbow back at a right angle, up on the legs, arm at full stretch, and through."""
    toss = [L((4.0, 19.0, -7.0), (8.5, 18.5, -4.0)), L((4.6, 22.0, -7.0), (8.6, 25.5, -6.0)), L((3.8, 27.0, -8.4), (6.0, 34.0, -9.0)), L((3.6, 27.5, -8.6), (5.4, 34.5, -9.4)),
            L((4.0, 24.0, -8.4), (7.0, 27.0, -7.0)), L((2.8, 18.6, -7.6), (5.4, 17.0, -4.0)), L((1.0, 18.2, -8.0), (3.0, 15.2, -6.0)), L((3.0, 18.6, -8.6), (7.0, 20.5, -3.5))]
    hit = [R((2.0, 18.6, 9.2), (6.0, 18.6, 7.6), (0.9, 0.6, 0)), R((-2.0, 18.8, 10.0), (0.4, 16.0, 12.6), (0.3, 0.6, 0.8)),
           R((-4.6, 22.6, 10.6), (-6.0, 27.0, 13.0), (-0.5, 1, 0.3)), R((-5.0, 24.5, 11.4), (-7.6, 27.0, 12.4), (-0.9, 0.35, 0.3), (0.2, 1, 0)),
           R((0.8, 31.0, 12.4), (2.6, 40.0, 14.0), (0.15, 1, 0.1)), R((5.0, 25.0, 10.4), (10.4, 24.4, 8.6), (0.9, 0.1, -0.2), (0.1, -1, 0)),
           R((4.4, 20.0, 7.6), (9.0, 17.6, 4.6), (0.9, -0.25, -0.5), (0.2, -1, 0)), READY_R]
    body = [dict(pitch=5, root=(0, 13.2)), dict(pitch=0, root=(0, 13.0), head_tilt=0.12), dict(pitch=-10, head_pitch=-6, head_tilt=0.26, root=(1.0, 12.2)), dict(pitch=-13, head_pitch=-6, head_tilt=0.28, root=(1.2, 11.6)),
            dict(pitch=8, head_pitch=0, head_tilt=0.18, root=(1.0, 15.4), face='grit'), dict(pitch=22, head_pitch=10, root=(1.4, 14.0), face='grit'), dict(pitch=26, head_pitch=10, root=(1.4, 12.6)), dict(pitch=10, head_pitch=4, root=(0, 12.0))]
    feet = [((-3.0, 2.4, 0), (4.0, 2.4, 0))] * 3 + [((-3.4, 3.0, -16), (4.4, 2.4, 0)), ((-3.0, 5.0, -56), (3.0, 4.4, -40)), ((-5.0, 5.4, -60), (5.0, 2.6, 0)), ((3.0, 4.4, 0), (4.0, 2.4, 0)), ((3.4, 2.4, 0), (-2.6, 2.4, 0))]
    return dict(body[i], near_foot=feet[i][0], far_foot=feet[i][1], stance=3.6, **hit[i], **toss[i])


def under(i):
    """The underarm serve: let it drop, and lift it."""
    return [
        dict(pitch=10, head_pitch=12, root=(0, 12.4), **R((-3.0, 18.0, 8.6), (-6.0, 14.4, 10.0), (-0.6, -0.8, 0.2)), **L((5.0, 19.6, -5.0), (10.0, 19.6, 1.0))),
        dict(pitch=14, head_pitch=14, root=(0.6, 11.6), **R((-1.0, 17.4, 9.0), (1.0, 12.4, 10.0), (0.5, -0.9, 0.3)), **L((4.0, 19.0, -7.0), (8.0, 19.0, -5.0)), face='grit'),
        dict(pitch=6, head_pitch=4, root=(1.0, 12.8), **R((4.0, 18.6, 8.6), (9.4, 18.0, 8.6), (0.95, 0.3, 0.1), (-0.3, 1, 0)), **L((1.0, 19.0, -9.0), (0, 17.0, -11.6))),
        dict(pitch=2, head_pitch=2, root=(1.0, 13.4), **R((5.0, 22.6, 7.6), (9.4, 27.0, 6.0), (0.5, 1, -0.2), (-1, 0.4, 0)), **L((-1.0, 19.4, -9.0), (-3.0, 17.0, -11.0))),
    ][i] | dict(near_foot=(-3.4, 2.6, -8), far_foot=(4.6, 2.4, 0), stance=3.8)


def forehand(i):
    """The volley: almost no swing. A step, and a punch in front of him."""
    return [
        dict(pitch=6, head_pitch=3, root=(-0.6, 11.8), **WIDE, **R((-0.6, 19.6, 11.6), (2.0, 23.0, 15.0), (0.1, 1, 0.4)), **L((3.6, 20.0, -8.0), (8.0, 23.0, -5.4))),
        dict(pitch=10, head_pitch=4, root=(1.0, 11.4), near_foot=(-3.0, 2.8, -16), far_foot=(6.0, 2.4, 0), stance=4.4, face='grit', **R((4.0, 20.8, 11.6), (9.0, 23.6, 13.6), (0.15, 1, 0.45)), **L((1.0, 19.4, -9.6), (3.0, 19.0, -13.4))),
        dict(pitch=14, head_pitch=5, root=(1.8, 11.4), near_foot=(-3.6, 3.2, -26), far_foot=(6.4, 2.4, 0), stance=4.4, face='grit', **R((5.6, 21.0, 9.6), (11.4, 22.6, 8.6), (0.6, 0.9, 0.0)), **L((-0.6, 19.4, -9.6), (-1.6, 18.4, -13.6))),
        dict(pitch=9, head_pitch=3, root=(0.4, 11.6), **WIDE, **R((4.0, 19.4, 9.6), (8.8, 20.6, 7.4), (0.4, 1, -0.1)), **L((2.4, 19.0, -8.8), (6.4, 20.4, -5.0))),
    ][i]


def backhand(i):
    """The same on the other side, the back of the hand going first."""
    return [
        dict(pitch=6, head_pitch=3, root=(-0.6, 11.8), **WIDE, **R((6.6, 20.4, 0.0), (6.4, 22.0, -10.4), (0.1, 1, -0.5)), **L((2.0, 20.0, -9.6), (5.4, 23.0, -9.8))),
        dict(pitch=10, head_pitch=4, root=(1.0, 11.4), near_foot=(6.0, 2.4, 0), far_foot=(-3.0, 2.8, -16), stance=4.4, face='grit', **R((8.0, 21.0, -1.0), (9.6, 22.6, -12.4), (0.15, 1, -0.5)), **L((0.0, 19.4, -9.6), (-1.6, 19.4, -13.0))),
        dict(pitch=12, head_pitch=5, root=(1.6, 11.4), near_foot=(6.4, 2.4, 0), far_foot=(-3.6, 3.2, -26), stance=4.4, face='grit', **R((7.6, 21.0, 2.0), (12.0, 22.0, -6.4), (0.6, 0.9, -0.2)), **L((-1.6, 19.6, -9.6), (-4.6, 19.0, -13.0))),
        dict(pitch=9, head_pitch=3, root=(0.4, 11.6), **WIDE, **R((4.0, 19.4, 8.6), (8.8, 20.6, 5.4), (0.4, 1, 0)), **L((2.4, 19.0, -8.8), (6.4, 20.4, -5.0))),
    ][i]


def drop(i):
    """The curta: a lunge, the face of the racket open under it, and hardly a touch."""
    ft = dict(near_foot=(8.6, 2.4, 0), far_foot=(-7.0, 3.6, -40), stance=3.6)
    return [
        dict(pitch=14, head_pitch=8, root=(0, 11.4), near_foot=(3.0, 4.2, 0), far_foot=(-3.6, 2.6, -10), **R((3.6, 18.6, 9.4), (8.0, 17.4, 9.0), (0.9, 0.3, 0.2), (-0.4, 1, 0)), **L((-1.0, 19.6, -9.6), (-3.6, 19.4, -13.0))),
        dict(pitch=24, head_pitch=10, root=(1.6, 9.4), **ft, **R((6.4, 18.0, 8.6), (12.4, 16.6, 8.4), (1, 0.12, 0.1), (-0.3, 1, 0)), **L((-2.6, 20.4, -9.6), (-6.6, 21.0, -12.0))),
        dict(pitch=22, head_pitch=6, root=(1.6, 9.8), **ft, **R((6.6, 19.6, 8.0), (12.4, 19.6, 7.0), (0.9, 0.5, 0), (-0.6, 1, 0)), **L((-2.6, 20.4, -9.6), (-6.6, 21.0, -12.0))),
        dict(pitch=12, head_pitch=4, root=(0.4, 11.2), **WIDE, **READY_R, **READY_L),
    ][i]


def lob(i):
    """From below, and up through it."""
    return [
        dict(pitch=14, head_pitch=6, root=(-0.6, 10.2), **WIDE, **R((-1.6, 17.4, 10.0), (-0.6, 11.8, 12.6), (0.6, -0.4, 0.8), (0.3, 1, 0)), **L((4.0, 20.0, -8.0), (9.0, 21.0, -6.0)), face='grit'),
        dict(pitch=10, head_pitch=2, root=(0.4, 10.6), **WIDE, **R((3.0, 17.6, 9.8), (8.0, 14.8, 10.6), (0.95, 0.1, 0.3), (-0.4, 1, 0)), **L((3.0, 19.6, -9.0), (6.0, 20.0, -11.0)), face='grit'),
        dict(pitch=0, head_pitch=-3, head_tilt=0.14, root=(0.8, 13.0), **WIDE, **R((5.0, 22.6, 9.6), (9.0, 28.0, 9.0), (0.4, 1, 0), (-1, 0.4, 0)), **L((0.6, 19.6, -9.6), (0.6, 18.0, -13.6))),
        dict(pitch=-4, head_pitch=-4, head_tilt=0.22, root=(0.6, 13.8), **WIDE, **R((3.6, 26.6, 9.6), (4.6, 33.0, 10.0), (-0.1, 1, -0.1), (-1, 0, 0)), **L((0.0, 19.0, -9.6), (-0.4, 16.6, -12.6))),
        dict(pitch=4, head_pitch=2, root=(0, 12.2), **WIDE, **READY_R, **READY_L),
    ][i]


def smash(i):
    """Side on with the free arm pointing at it, off the ground, and down on it."""
    return [
        dict(pitch=-4, head_pitch=-2, head_tilt=0.2, root=(-0.6, 11.6), near_foot=(-3.6, 2.4, 0), far_foot=(4.0, 2.4, 0), **R((-3.6, 22.4, 10.6), (-3.0, 27.0, 13.4), (-0.3, 1, 0.3)), **L((4.0, 26.6, -8.0), (7.4, 33.4, -8.6))),
        dict(pitch=-12, head_pitch=-5, head_tilt=0.26, root=(-0.6, 14.6), near_foot=(-5.0, 6.4, -70), far_foot=(1.6, 6.0, -56), face='grit', **R((-5.0, 24.4, 11.4), (-8.0, 27.4, 12.4), (-0.85, 0.5, 0.3), (0.3, 1, 0)), **L((4.0, 27.0, -8.4), (6.6, 34.0, -9.0))),
        dict(pitch=8, head_pitch=2, head_tilt=0.18, root=(0.6, 15.4), near_foot=(-6.4, 9.0, -84), far_foot=(-1.0, 5.4, -56), face='grit', **R((1.8, 31.4, 12.4), (4.0, 40.4, 14.0), (0.22, 1, 0.1)), **L((3.6, 22.0, -8.8), (6.4, 22.0, -5.4))),
        dict(pitch=28, head_pitch=14, root=(0.6, 15.0), near_foot=(-6.4, 9.0, -84), far_foot=(-3.0, 5.4, -56), face='grit', **R((6.0, 24.6, 10.2), (11.4, 22.6, 8.6), (0.9, -0.3, -0.2), (0.4, -1, 0)), **L((1.6, 18.4, -8.6), (3.4, 16.0, -5.4))),
        dict(pitch=28, head_pitch=12, root=(0.4, 12.0), near_foot=(3.6, 2.8, 0), far_foot=(-3.6, 3.0, -20), **R((4.4, 20.0, 7.6), (9.4, 17.0, 5.0), (0.9, -0.2, -0.5), (0.2, -1, 0)), **L((-1.0, 18.6, -9.0), (-2.0, 16.6, -12.0))),
        dict(pitch=12, head_pitch=4, root=(0, 11.6), **WIDE, **READY_R, **READY_L),
    ][i]


def gancho(i):
    """The hook, for a ball already past him: leaning back, and a straight arm sweeping up and over."""
    ft = dict(near_foot=(-6.0, 2.4, 0), far_foot=(5.0, 2.6, 8), stance=4.6)
    return [
        dict(pitch=-6, head_pitch=-6, head_tilt=0.24, root=(-0.6, 12.0), **ft, **R((-1.6, 18.0, 11.4), (-3.0, 14.6, 16.0), (-0.2, -0.5, 1)), **L((4.4, 24.6, -9.0), (8.4, 30.0, -10.0))),
        dict(pitch=-16, head_pitch=-8, head_tilt=0.28, root=(-1.4, 11.8), **ft, face='grit', **R((-3.6, 22.4, 12.4), (-6.6, 23.0, 18.6), (-0.4, 0.2, 1)), **L((4.0, 25.6, -9.4), (7.0, 31.0, -11.0))),
        dict(pitch=-20, head_pitch=-8, head_tilt=0.28, root=(-1.6, 13.4), near_foot=(-6.0, 3.6, -30), far_foot=(5.0, 4.6, 14), stance=4.6, face='grit', **R((-3.0, 30.0, 12.8), (-4.6, 39.0, 15.0), (-0.2, 1, 0.25)), **L((2.6, 22.0, -10.4), (3.6, 21.6, -15.0))),
        dict(pitch=-2, head_pitch=0, head_tilt=0.1, root=(-0.4, 13.0), near_foot=(-2.4, 5.0, -40), far_foot=(3.6, 2.4, 0), stance=4.0, face='grit', **R((3.0, 30.0, 11.6), (8.6, 35.0, 10.6), (0.8, 0.7, 0.1), (0.6, -1, 0)), **L((0.0, 19.4, -10.0), (-1.4, 17.6, -14.0))),
        dict(pitch=16, head_pitch=6, root=(0.4, 12.0), near_foot=(4.0, 2.4, 0), far_foot=(-3.0, 2.8, -14), stance=4.0, **R((5.4, 21.0, 8.0), (10.4, 19.6, 4.6), (0.9, 0.1, -0.6), (0.2, -1, 0)), **L((-1.0, 19.0, -9.6), (-2.4, 17.6, -13.0))),
    ][i]


def veronica(i):
    """The high backhand: the racket behind the other shoulder, and over."""
    return [
        dict(pitch=-3, head_pitch=-3, head_tilt=0.2, root=(-0.4, 12.2), **WIDE, **R((4.6, 25.0, 2.0), (3.6, 29.0, -10.6), (-0.4, 0.7, -0.6)), **L((-1.0, 20.0, -10.0), (-3.0, 20.0, -14.0))),
        dict(pitch=0, head_pitch=-2, head_tilt=0.24, root=(0, 14.0), near_foot=(1.6, 4.4, -40), far_foot=(-1.6, 3.6, -30), stance=4.4, face='grit', **R((5.0, 30.4, 1.0), (5.4, 38.6, -8.6), (0.1, 1, -0.3)), **L((-1.0, 19.4, -10.0), (-3.0, 18.4, -14.4))),
        dict(pitch=12, head_pitch=4, root=(0.6, 12.8), **WIDE, face='grit', **R((6.0, 24.6, 9.0), (10.6, 25.0, 12.6), (0.6, 0.1, 0.8), (0.4, -1, 0)), **L((-1.0, 19.0, -9.6), (-3.0, 17.4, -13.0))),
        dict(pitch=10, head_pitch=4, root=(0, 11.6), **WIDE, **READY_R, **READY_L),
    ][i]


def block(i):
    """A wall: low and wide, the racket still in both hands' reach while a smash comes at him."""
    k = (0, -0.8, 0.4)[i]
    return dict(pitch=10 - i * 5, head_pitch=4, root=(-1.2 - (i == 1) * 1.2, 8.8 + k), near_foot=(2.0, 2.4, 0), far_foot=(-1.6, 2.4, 0), stance=6.6, face='grit',
                **R((3.0, 17.6, 11.0), (7.4 - (i == 1) * 1.6, 16.6, 13.0), (0.05, 1, 0.25)), **L((4.0, 18.6, -8.0), (8.6 - (i == 1), 19.0, -2.6)))


def dive(i):
    """The peixinho: a crouch, off he goes, flat, a slide on his chest, and up again."""
    return [
        dict(pitch=34, head_pitch=14, root=(0, 9.4), near_foot=(4.0, 2.4, 0), far_foot=(-5.6, 3.2, -40), face='grit', **R((4.6, 20.0, 8.8), (9.6, 21.6, 9.0), (1, 0.5, 0)), **L((3.0, 20.0, -9.0), (7.0, 21.0, -10.0))),
        dict(pitch=66, head_pitch=28, root=(2.0, 13.0), near_foot=(-8.6, 9.0, -86), far_foot=(-7.0, 5.6, -66), face='grit', **R((3.6, 28.6, 8.0), (5.6, 35.0, 8.0), (0.1, 1, 0.05)), **L((3.6, 26.4, -8.4), (6.4, 30.6, -10.0))),
        dict(pitch=84, head_pitch=40, root=(2.0, 9.0), near_foot=(-11.4, 9.0, -96), far_foot=(-11.0, 7.0, -90), face='grit', **R((2.6, 29.4, 7.6), (3.4, 36.0, 7.6), (0.02, 1, 0.03)), **L((3.0, 26.4, -8.6), (5.6, 29.6, -11.4))),
        dict(pitch=88, head_pitch=46, root=(1.0, 5.6), near_foot=(-12.0, 7.6, -112), far_foot=(-12.6, 5.0, -96), face='grit', **R((2.0, 29.0, 8.6), (1.4, 35.0, 10.0), (-0.05, 1, 0.12)), **L((3.0, 26.0, -8.6), (4.6, 29.6, -10.4))),
        dict(pitch=52, head_pitch=20, root=(-1.0, 7.0), near_foot=(3.0, 2.4, 0), far_foot=(-9.4, 3.4, -80), **R((5.4, 19.6, 8.6), (9.6, 18.4, 9.6), (0.7, 1, 0)), **L((6.0, 19.6, -7.6), (10.6, 16.6, -7.6))),
        dict(pitch=20, head_pitch=8, root=(-0.6, 10.0), near_foot=(3.6, 2.4, 0), far_foot=(-4.4, 3.0, -30), **READY_R, **READY_L),
    ][i]


def tap(i):
    """Rackets together with the partner, who does the same from the other side."""
    k = (0, 3.0, 4.6, 2.0)[i % 4]
    return dict(pitch=2, root=(0, 13.4), near_foot=(0.6, 2.4, 0), far_foot=(-0.4, 2.4, 0), stance=3.2, **R((2.0, 21.0, 11.0), (4.0, 24.0 + k, 14.6), (0.1, 1, 0.55)), **L((0.6, 17.6, -7.6), (2.0, 13.6, -8.0)))


def celebrate(i):
    k = (0, 0.6, 1.0, 1.0, 0.6, 0)[i % 6]
    air = i % 6 in (1, 2, 3, 4)
    return dict(pitch=-4, head_pitch=-2, head_tilt=0.1, root=(0, 13.4 + k), near_foot=(-1.4, 3.0 + k * 3, -36) if air else (0.6, 2.4, 0), far_foot=(1.4, 3.0 + k * 2, -26) if air else (-0.4, 2.4, 0), stance=3.6,
                **R((0.4, 26.0, 11.0), (1.0, 32.0 + k, 13.6), (0.1, 1, 0.5 - k * 0.5)), **L((0.4, 26.0, -11.0), (1.4, 32.0 + k, -13.0)))


def sad(i):
    return dict(pitch=16, head_pitch=22, root=(0, 12.6 - 0.3 * i), near_foot=(1.0, 2.4, 0), far_foot=(-1.5, 2.4, 0), face='sad', **R((0.6, 17.0, 7.6), (1.6, 13.4, 9.4), (0.8, -0.35, 0.6), (0, 1, 0)), **L((0.6, 17.0, -7.6), (1.6, 12.4, -8.0)))


def stand(i):
    """Between points, the racket on his shoulder."""
    return dict(pitch=0, root=(0, 13.5 - (0, 0.2, 0.4, 0.2)[i % 4]), near_foot=(0.6, 2.4, 0), far_foot=(-0.4, 2.4, 0), stance=3.2, face='blink' if i % 4 == 3 else 'smile',
                **R((1.0, 18.6, 9.4), (3.6, 20.0, 13.0), (-0.4, 1, 0.5), (1, 0.4, 0)), **L((0.4, 17.4, -7.6), (1.6, 13.0, -8.0)))


ANIMS = {   # frames, pose, milliseconds, and the frame that meets the ball
    'ready': (4, ready, 190, None), 'run': (8, run, 80, None), 'back': (8, back, 85, None), 'side': (4, side, 85, None), 'serve': (8, serve, 95, 4), 'under': (4, under, 110, 2),
    'forehand': (4, forehand, 75, 1), 'backhand': (4, backhand, 75, 1), 'drop': (4, drop, 100, 1), 'lob': (5, lob, 85, 1), 'smash': (6, smash, 85, 2), 'gancho': (5, gancho, 90, 2),
    'veronica': (4, veronica, 95, 1), 'block': (3, block, 100, 1), 'dive': (6, dive, 105, 2), 'tap': (4, tap, 120, None), 'celebrate': (6, celebrate, 95, None), 'sad': (2, sad, 400, None), 'stand': (4, stand, 240, None),
}
NAMES = {'ready': 'READY', 'run': 'RUN', 'back': 'GOING BACK', 'side': 'SHUFFLE', 'serve': 'SERVE (SAQUE)', 'under': 'UNDERARM SERVE', 'forehand': 'FOREHAND VOLLEY', 'backhand': 'BACKHAND VOLLEY', 'drop': 'DROP (CURTA)', 'lob': 'LOB',
         'smash': 'SMASH', 'gancho': 'HOOK (GANCHO)', 'veronica': 'VERONICA', 'block': 'BLOCK', 'dive': 'DIVE (PEIXINHO)', 'tap': 'RACKET TAP', 'celebrate': 'POINT WON', 'sad': 'POINT LOST', 'stand': 'BETWEEN POINTS'}
