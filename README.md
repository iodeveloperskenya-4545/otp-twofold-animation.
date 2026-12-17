# OTP Verification · Twofold

> Downloaded from **Starloom**: https://starloom-in.netlify.app/resources/otp-twofold
> Follow us on Instagram for more animated components: [@starloom.in](https://instagram.com/starloom.in)

```bash
npm install
npm run dev
```

## Use it in your own project
Copy the `src/otp-twofold/` folder (it is self-contained), install the packages below, then:

```tsx
import { OtpTwofold } from './otp-twofold'

<OtpTwofold />
```

## How it works
The code is shown as two halves, `482 · 916`. One real `<input autocomplete="one-time-code">` sits over the drawn
field, so typing, pasting, phone autofill and screen readers all work as usual.

- **Typing:** each half sets in ink when it is complete and tips on the dash.
- **Checking:** the sixth digit sends the code; the halves join into one bar that winds up while it waits.
- **Right code:** the bar folds at the dash, the digits slide into the joint and the halves become one green tick.
- **Wrong code:** the seam opens, a red "!" stands up, and the rejected code moves to the status line, struck through.

Out of the box it uses the mock in `service.ts`: `482916` is accepted, any other code is refused (3 attempts).

## Connect your API
```tsx
<OtpTwofold
  destination="+91 98••• ••821"
  verify={async (code) => {
    const res = await fetch('/api/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    const data = await res.json()
    // a thrown error shows "Couldn't check the code · Try again" and keeps the code
    return { ok: data.ok, attemptsLeft: data.attemptsLeft }
  }}
  resend={async () => {
    await fetch('/api/otp/resend', { method: 'POST' })
  }}
  onVerified={() => router.push('/home')}
/>
```

## Props
| Prop | Default | |
| --- | --- | --- |
| `verify(code)` | mock | Returns `Promise<{ ok: boolean; attemptsLeft: number }>`. A rejected promise offers a retry. |
| `resend()` | mock | Sends a new code. Restarts the countdown and unlocks the field after 3 misses. |
| `destination` | `+91 98••• ••821` | Where the code was sent, shown under the title. |
| `resendAfter` | `30` | Seconds before a new code can be requested. |
| `theme` | `'light'` | `'light'` or `'dark'`. |
| `accent` | `#16A34A` | The one colour: the verified tick. Any CSS colour. |
| `onResult(result)` | | Fires the moment the server answers. |
| `onVerified(code)` | | Fires once the tick has formed. Navigate from here, so the animation is never cut off. |
| `onContinue()` | starts over | The Continue button. |
| `autoFocus` | `false` | Focus the field on mount. |

Through a `ref`: `focus()`, `paste(text)`, `typeDigit(digit)`, `backspace()`, `submit()`, `reset()`.

## Good to know
- Accessible: one labelled input (`inputMode="numeric"`, `autocomplete="one-time-code"`), status messages read out by
  screen readers, `aria-busy` while checking and `aria-invalid` after a wrong code.
- `prefers-reduced-motion` keeps every state and swaps the movement for short fades.
- Pasting a whole SMS works: the code is picked out of the text.
- Colours and fonts are CSS variables on `.tf` in `otp-twofold.css` (`--tf-ink`, `--tf-ok`, `--tf-err`, …).
- On phones narrower than the card, it scales down as a whole.

## Packages
- `gsap` ^3.15.1
- `react` ^19.3.1
- `react-dom` ^19.3.1
- No CSS framework: base styles (Tailwind CSS preflight, MIT) are inlined in `src/index.css`

## Files
- `src/otp-twofold/OtpTwofold.tsx`
- `src/otp-twofold/Swap.tsx`
- `src/otp-twofold/choreography.ts`
- `src/otp-twofold/fold.ts`
- `src/otp-twofold/index.ts`
- `src/otp-twofold/layout.ts`
- `src/otp-twofold/lib/StarloomLogo.tsx`
- `src/otp-twofold/lib/sl-mark-mask.png`
- `src/otp-twofold/otp-twofold.css`
- `src/otp-twofold/service.ts`
- `src/otp-twofold/spring.ts`
