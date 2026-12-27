import './keyboard.css'

export const keyboard = {
  tr: ['qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'],
  en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
}

// Shown on touch screens only. System keyboards compose words and may hold letters back.
export function ScreenKeyboard({ lang, press, extra, marks }: {
  marks?: Record<string, string>
  lang: keyof typeof keyboard, press: (key: string) => void, extra?: [key: string, label: string]
}) {
  function key(value: string, label: string) {
    return <button type="button" key={value} data-mark={marks?.[value]} onPointerDown={event => {
      // The next thumb often lands before the last one lifts, so every finger counts.
      if (event.button === 0) press(value)
    }} onClick={event => {
      if (event.detail === 0) press(value)
    }}>{label}</button>
  }
  return <div className="screen-keys"><div>
    {keyboard[lang].map(row => <div key={row}>{[...row].map(char => key(char, char.toLocaleUpperCase(lang)))}</div>)}
    {extra && key(...extra)}
  </div></div>
}
