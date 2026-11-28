// Phones: while the on-screen keyboard is open, iPhone Safari lets "fixed"
// bars float in the middle of the screen. We mark <html class="kb-open">
// whenever a text field has focus on a touch device, and CSS hides the bottom
// bars (.hide-on-kb) until the keyboard closes.
const TEXT = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=file]):not([type=color]), textarea, select, [contenteditable=""], [contenteditable="true"]'

export function watchKeyboard() {
  if (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches) return
  const root = document.documentElement
  const isText = (el) => !!el && el.matches?.(TEXT) && !el.readOnly && !el.disabled
  const update = () => root.classList.toggle('kb-open', isText(document.activeElement))
  document.addEventListener('focusin', update)
  // Wait a moment: focus may be moving straight to the next field
  document.addEventListener('focusout', () => setTimeout(update, 120))
}
