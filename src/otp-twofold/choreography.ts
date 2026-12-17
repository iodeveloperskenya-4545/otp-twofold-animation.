import gsap from 'gsap'
import type { Fold } from './fold'
import { CAPSULE, GRAVITY, GREEN_SPEED, GROUP, INNER, LENGTH, OUTER, TICK, VERTEX, slotDist } from './layout'
import { SPRINGS, springDuration, springEase, springTimeAt } from './spring'

/**
 * Timing (seconds, from the moment each event happens). Every beat answers a real event: a key, a complete half,
 * the request going out, the server's answer.
 *
 * DIGIT     0.00–0.30  the figure drops in from −16 px on a spring; its empty-slot dot shrinks away
 * HALF      0.00–0.22  ink fills the half from the slot typed last; each figure turns light as the ink passes it
 *           0.22–0.95  the half tips on the dash (outer end +10 px) and springs back level; its figures lean in 3 px
 * JOIN      0.00–0.28  the ink closes the gap; the dash sinks under it and comes back as a light hinge dot
 * WAIT      every 0.34 s while the request is open: light runs into the hinge, the dot clicks and the bar crouches
 *           one notch (outer ends down, at most 3°). The same for every code: nothing gives the answer away.
 * SUCCESS   0.00 the dot turns green · 0.04–1.20 the bar folds up at the dot (spring) while the hinge sinks to centre
 *           ~0.20–0.68 the figures slide down the slopes into the joint (gravity); the halves thin and shorten
 *           0.70–1.26 green flows from the joint to both tips · 0.70 the card settles · 1.20 one ring
 * FAILURE   0.00 the dot turns red · 0.04–0.64 the seam opens, the halves ease 10 px apart, the ink fades
 *           0.10–0.42 the dot stands up into a "!" · 1.00–1.40 the figures sink out, right to left
 *           1.36–1.80 the "!" folds back into the dash, the halves close, the caret returns to slot 1
 */

const timeline = (f: Fold, vars: gsap.TimelineVars = {}) => gsap.timeline({ ...vars, onUpdate: f.touch })
const side = (f: Fold, s: 0 | 1) => f.digits.slice(s * GROUP, s * GROUP + GROUP)

const DROP = { duration: springDuration(SPRINGS.drop), ease: springEase(SPRINGS.drop) }
const TIP = { duration: springDuration(SPRINGS.tip), ease: springEase(SPRINGS.tip) }
const FOLD = { duration: springDuration(SPRINGS.fold), ease: springEase(SPRINGS.fold) }
const PART = { duration: springDuration(SPRINGS.part), ease: springEase(SPRINGS.part) }
/** The figures start to slide once the halves have folded past 15° of their 45°. */
const POUR_AT = 0.04 + springTimeAt(SPRINGS.fold, 15 / TICK.angleShort)
const POUR_T = Math.sqrt((2 * slotDist(0)) / GRAVITY) + 0.02
/** When the last figure has gone into the joint: the tick is complete (black) and green starts to flow. */
export const SEAT_AT = POUR_AT + POUR_T
/** Extra pour time for the last gulp to fade (e^(−0.45/0.07) ≈ 0). */
const POUR_SETTLE = 0.45

/** A figure drops into its slot. */
export function dropIn(f: Fold, i: number, char: string, delay = 0, reduce = false) {
  const D = f.digits[i]
  gsap.killTweensOf(D)
  gsap.set(D, { char, d: slotDist(i), shift: 0, drop: reduce ? 0 : -11, scale: reduce ? 1 : 1.12, alpha: 0 })
  f.touch()
  const t = timeline(f, { delay })
  if (!reduce) t.to(D, { drop: 0, scale: 1, ...DROP }, 0)
  t.to(D, { alpha: 1, duration: reduce ? 0.12 : 0.07, ease: 'power1.out' }, 0)
  t.to(D, { dot: 0, duration: 0.12, ease: 'power2.in' }, 0)
  return t
}

/** A figure is deleted: it sinks and its empty-slot dot comes back. */
export function liftOut(f: Fold, i: number) {
  const D = f.digits[i]
  gsap.killTweensOf(D)
  gsap.to(D, {
    drop: 6,
    alpha: 0,
    duration: 0.14,
    ease: 'power2.in',
    onUpdate: f.touch,
    onComplete: () => {
      D.char = ''
      D.drop = 0
      D.shift = 0
      f.touch()
    },
  })
  gsap.to(D, { dot: 1, duration: 0.12, delay: 0.04, ease: 'power2.out', onUpdate: f.touch })
}

/** A half tips on the dash (its outer end lifts) and springs back level; its figures lean towards the dash. */
export function tip(f: Fold, s: 0 | 1) {
  const A = f.arms[s]
  const t = timeline(f)
  t.to(A, { angle: 4.5, duration: 0.16, ease: 'power2.out', overwrite: 'auto' }, 0)
  t.to(A, { angle: 0, ...TIP }, 0.16)
  t.to(side(f, s), { shift: -3, duration: 0.16, ease: 'power2.out' }, 0)
  t.to(side(f, s), { shift: 0, ...TIP }, 0.16)
  return t
}

/**
 * A half is complete: ink fills it from the slot typed last (the inner end for the first half, the outer end for
 * the second), the figures turn light as the ink passes them, the half lifts off the card and tips on the dash.
 */
export function setHalf(f: Fold, s: 0 | 1, opts: { delay?: number; tease?: boolean } = {}) {
  const A = f.arms[s]
  const fromInner = s === 0
  // only what this beat animates: a wrong code's halves may still be easing back together (apart)
  gsap.killTweensOf(A, 'a,b,bloom,ink,width,angle,well')
  gsap.set(A, { a: fromInner ? INNER : OUTER, b: fromInner ? INNER : OUTER, bloom: 0, ink: 1, width: CAPSULE, angle: 0, well: 1 })
  f.touch()
  const t = timeline(f, { delay: opts.delay ?? 0 })
  t.to(A, { bloom: 1, duration: 0.1, ease: 'power2.out' }, 0)
  t.to(A, fromInner ? { b: OUTER, duration: 0.22, ease: 'power3.inOut' } : { a: INNER, duration: 0.22, ease: 'power3.inOut' }, 0)
  t.to(f.hinge, { dashInk: 1, lift: 1, duration: 0.22, ease: 'power2.out' }, 0)
  t.to(A, { well: 0, duration: 0.1 }, 0.22)
  if (opts.tease !== false) t.add(tip(f, s), 0.22)
  return t
}

/** A complete half loses a figure: its ink fades off and the well comes back. */
export function unsetHalf(f: Fold, s: 0 | 1, otherSet: boolean) {
  const A = f.arms[s]
  gsap.killTweensOf(A, 'a,b,bloom,ink,width,angle,well')
  // the half's tip may still be swinging its figures; the hinge may still be lifting from the fill
  gsap.killTweensOf(side(f, s), 'shift')
  if (!otherSet) gsap.killTweensOf(f.hinge, 'dashInk,lift')
  const t = timeline(f)
  t.to(A, { well: 1, duration: 0.08 }, 0)
  t.to(A, { ink: 0, angle: 0, duration: 0.16, ease: 'power1.out' }, 0)
  t.to(side(f, s), { shift: 0, duration: 0.16 }, 0)
  if (!otherSet) t.to(f.hinge, { dashInk: 0.3, lift: 0, duration: 0.16 }, 0)
  return t
}

/** The code goes out: the ink closes the gap and the dash comes back as a light dot on the seam ("482 • 916"). */
export function join(f: Fold, reduce = false) {
  // the dot always comes back neutral, whatever the last answer was
  gsap.set(f.hinge, { dotOk: 0, dotErr: 0 })
  const t = timeline(f)
  t.to(f.arms, { a: 0, duration: reduce ? 0.15 : 0.28, ease: 'power3.inOut', overwrite: 'auto' }, 0)
  t.to(f.hinge, { dash: 0, duration: 0.14, ease: 'power2.in', overwrite: 'auto' }, 0)
  t.fromTo(f.hinge, { dot: 0 }, { dot: 3, duration: reduce ? 0.15 : 0.26, ease: reduce ? 'none' : 'back.out(2.6)', immediateRender: false }, reduce ? 0.1 : 0.18)
  return t
}

export const NOTCH = 0.34

/**
 * One notch of the wind-up while the request is open (n = 1, 2, 3…): light runs in, the dot clicks, the bar crouches.
 * It takes the halves' angle over from a tip that may still be settling. Reduced motion: only the dot clicks.
 */
export function notch(f: Fold, n: number, reduce = false) {
  const t = timeline(f)
  if (reduce) {
    t.to(f.hinge, { dot: 4, duration: 0.08 }, 0.2)
    t.to(f.hinge, { dot: 3, duration: 0.12 }, 0.28)
    return t
  }
  const depth = -Math.min(3, n)
  t.fromTo(f.arms, { band: 0 }, { band: 1, duration: 0.22, ease: 'power1.in', immediateRender: false }, 0)
  t.fromTo(f.arms, { bandAlpha: 0 }, { bandAlpha: 1, duration: 0.08, ease: 'none', immediateRender: false }, 0)
  t.to(f.arms, { bandAlpha: 0, duration: 0.07, ease: 'power1.in' }, 0.18)
  t.to(f.hinge, { dot: 4.2, duration: 0.06, ease: 'power2.out' }, 0.21)
  t.to(f.hinge, { dot: 3, duration: 0.16, ease: 'power2.inOut' }, 0.27)
  t.to(f.arms, { angle: depth, duration: 0.14, ease: 'back.out(2.2)', overwrite: 'auto' }, 0.21)
  t.to(f.hinge, { lift: 1 - 0.1 * Math.min(3, n), duration: 0.14 }, 0.21)
  return t
}

export interface SuccessHooks {
  /** The tick is complete: settle the card. */
  onSeat: () => void
  /** Swap the copy to the verified state. */
  onText: () => void
  /** Bring in the next action. */
  onActions: () => void
  onDone: () => void
}

/** The right code: the bar folds at the dot, the figures pour into the joint, green flows out to the tips. */
export function success(f: Fold, hooks: SuccessHooks, reduce = false) {
  const H = f.hinge
  const [L, R] = f.arms
  if (reduce) return successReduced(f, hooks)
  const from = { l: L.angle, r: R.angle, x: H.x, y: H.y }
  const st = { p: 0, t: 0 }
  const shape = () => f.shapeSuccess(from, st.p, st.t)
  const t = timeline(f)
  t.to(H, { dotOk: 1, duration: 0.12, ease: 'power1.out' }, 0)
  t.to(H, { dot: 4.5, duration: 0.22, ease: 'back.out(2.4)' }, 0)
  t.to(f.arms, { bandAlpha: 0, duration: 0.08 }, 0)
  t.to(st, { p: 1, ...FOLD, onUpdate: shape }, 0.04)
  // the pour clock runs on past the last arrival so the joint's last gulp settles back to the stroke width
  t.to(st, { t: POUR_T + POUR_SETTLE, duration: POUR_T + POUR_SETTLE, ease: 'none', onUpdate: shape }, POUR_AT)
  t.to(L, { green: TICK.short, duration: TICK.short / GREEN_SPEED, ease: 'power1.inOut' }, SEAT_AT + 0.02)
  t.to(R, { green: TICK.long, duration: TICK.long / GREEN_SPEED, ease: 'power1.inOut' }, SEAT_AT + 0.02)
  t.to(H, { shadowOk: 1, lift: 1, duration: 0.45, ease: 'power1.out' }, SEAT_AT)
  t.call(hooks.onSeat, [], SEAT_AT)
  t.call(hooks.onText, [], SEAT_AT + 0.26)
  t.fromTo(H, { ring: 52, ringAlpha: 0.5 }, { ring: 124, ringAlpha: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, SEAT_AT + 0.5)
  t.call(hooks.onActions, [], SEAT_AT + 0.56)
  t.call(hooks.onDone, [], SEAT_AT + 1.2)
  return t
}

/** Reduced motion: the figures fade out and the finished tick fades in. */
function successReduced(f: Fold, hooks: SuccessHooks) {
  const H = f.hinge
  const [L, R] = f.arms
  const t = timeline(f)
  t.to([L, R], { ink: 0, duration: 0.15 }, 0)
  t.to(f.digits, { alpha: 0, duration: 0.15 }, 0)
  t.to(H, { dot: 0, duration: 0.15 }, 0)
  t.call(
    () => {
      Object.assign(L, { angle: TICK.angleShort, a: 0, b: TICK.short, width: TICK.stroke, green: TICK.short, apart: 0 })
      Object.assign(R, { angle: TICK.angleLong, a: 0, b: TICK.long, width: TICK.stroke, green: TICK.long, apart: 0 })
      Object.assign(H, { x: VERTEX.x, y: VERTEX.y, dotOk: 1, shadowOk: 1 })
      f.touch()
    },
    [],
    0.16,
  )
  t.to([L, R], { ink: 1, duration: 0.25 }, 0.16)
  t.to(H, { dot: TICK.stroke / 2, duration: 0.25 }, 0.16)
  t.call(hooks.onSeat, [], 0.4)
  t.call(hooks.onText, [], 0.4)
  t.call(hooks.onActions, [], 0.45)
  t.call(hooks.onDone, [], 0.6)
  return t
}

export interface FailureHooks {
  /** The figures have left: show the rejected code next to the message. */
  onEvidence: () => void
  /** Back to the empty field. */
  onReady: () => void
}

/** A wrong code: the load gives way. The seam opens, the halves ease apart, the dot stands up into a red "!". */
export function failure(f: Fold, hooks: FailureHooks, reduce = false) {
  const H = f.hinge
  const k = reduce ? 0.5 : 1
  const t = timeline(f)
  t.to(H, { dotErr: 1, duration: 0.12, ease: 'power1.out' }, 0)
  t.to(f.arms, { well: 1, duration: 0.1 }, 0.04)
  t.to(H, { lift: 0, duration: 0.4 }, 0.08)
  t.to(H, { bang: 1, duration: reduce ? 0.15 : 0.32, ease: reduce ? 'none' : 'back.out(1.8)' }, 0.1)
  t.to(H, { dot: 2.4, duration: 0.2 }, 0.1)
  if (reduce) {
    t.to(f.arms, { a: INNER, apart: 10, angle: 0, bandAlpha: 0, duration: 0.2 }, 0.04)
    t.to(f.arms, { ink: 0, duration: 0.14 }, 0.08)
  } else {
    // the seam opens and the halves ease apart; then the ink drains out of each half, away from the "!",
    // and each figure turns back to ink as the edge passes it: the wrong code stays readable on the wells
    t.to(f.arms, { a: INNER, duration: 0.2, ease: 'power2.out' }, 0.04)
    t.to(f.arms, { apart: 10, angle: 0, bandAlpha: 0, ...PART }, 0.04)
    t.to(f.arms, { a: OUTER, duration: 0.34, ease: 'power2.inOut' }, 0.24)
    t.to(f.arms, { bloom: 0, duration: 0.1, ease: 'power2.in' }, 0.5)
  }
  t.set(f.arms, { ink: 0, a: INNER, b: OUTER, bloom: 1 }, 0.62)
  // the rejected figures sink out, right to left, and the empty-slot dots come back
  for (let n = 0; n < LENGTH; n++) {
    const D = f.digits[LENGTH - 1 - n]
    t.to(D, { drop: 10, alpha: 0, duration: 0.18 * k, ease: 'power2.in' }, 1.0 + n * 0.045 * k)
    t.to(D, { dot: 1, duration: 0.14, ease: 'power2.out' }, 1.08 + n * 0.045 * k)
  }
  t.call(hooks.onEvidence, [], 1.05)
  t.to(H, { bang: 0, dot: 0, duration: 0.22, ease: 'power2.in' }, 1.36)
  t.set(H, { dotErr: 0 }, 1.6)
  t.fromTo(H, { dash: 0, dashErr: 1, dashInk: 1 }, { dash: 1, duration: 0.2, ease: 'power2.out', immediateRender: false }, 1.5)
  t.to(H, { dashErr: 0, dashInk: 0.3, duration: 0.3, ease: 'power1.inOut' }, 1.62)
  if (reduce) t.to(f.arms, { apart: 0, duration: 0.2 }, 1.38)
  else t.to(f.arms, { apart: 0, ...PART }, 1.38)
  t.call(
    () => {
      for (const D of f.digits) Object.assign(D, { char: '', drop: 0, shift: 0 })
      f.touch()
      hooks.onReady()
    },
    [],
    1.6,
  )
  return t
}

/** The answer never came (network): the seam opens without a verdict, the code stays and stays complete. */
export function release(f: Fold, reduce = false) {
  const t = timeline(f)
  if (reduce) t.to(f.arms, { a: INNER, angle: 0, bandAlpha: 0, duration: 0.2 }, 0)
  else t.to(f.arms, { a: INNER, angle: 0, bandAlpha: 0, ...PART }, 0)
  t.to(f.hinge, { dot: 0, duration: 0.16, ease: 'power2.in' }, 0)
  t.to(f.hinge, { dash: 1, duration: 0.2, ease: 'power2.out' }, 0.16)
  return t
}

