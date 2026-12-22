// Shared workstation layout constants so every composite prop sits flush
// on DESK_TOP_Y = 0 with zero floating or interpenetration.

export const DESK_TOP_Y = 0
export const DESK_WIDTH = 4.9
export const DESK_DEPTH = 2.15
export const DESK_THICKNESS = 0.085

export const MAT_WIDTH = 2.38
export const MAT_DEPTH = 0.96
export const MAT_THICKNESS = 0.008
export const MAT_POS = [-0.14, DESK_TOP_Y + MAT_THICKNESS / 2, 0.3]
export const MAT_TOP_Y = DESK_TOP_Y + MAT_THICKNESS

export const KB_POS = [-0.26, MAT_TOP_Y, 0.35]
export const KB_TILT = 0.11 // ~6.3 deg ergonomic typing angle

export const MOUSE_POS = [0.64, MAT_TOP_Y, 0.36]

export const MONITOR_POS = [-0.16, DESK_TOP_Y, -0.46]
export const MONITOR_SCREEN_W = 1.88
export const MONITOR_SCREEN_H = 1.05
export const MONITOR_CENTER_Y = 0.78

export const PC_POS = [1.56, DESK_TOP_Y, -0.24]
export const PC_ROT_Y = -0.34 // angled subtly toward the viewer so glass interior shines

export const SPEAKER_LEFT_POS = [-1.42, DESK_TOP_Y, -0.32]
export const SPEAKER_RIGHT_POS = [1.02, DESK_TOP_Y, -0.44]

export const WALL_Z = -1.08

// Compact 65% ANSI mechanical keyboard layout (5 sculpted rows, 68 real 3D keys).
// Each tuple: [legend, widthInUnits, codeKey, rowTint]
export const KEY_UNIT = 0.084
export const KEY_GAP = 0.007

export const KEYBOARD_ROWS = [
  [
    ['ESC', 1, 'Escape', 'accent'],
    ['1', 1, '1'],
    ['2', 1, '2'],
    ['3', 1, '3'],
    ['4', 1, '4'],
    ['5', 1, '5'],
    ['6', 1, '6'],
    ['7', 1, '7'],
    ['8', 1, '8'],
    ['9', 1, '9'],
    ['0', 1, '0'],
    ['-', 1, '-'],
    ['=', 1, '='],
    ['BKSP', 2, 'Backspace', 'mod'],
    ['DEL', 1, 'Delete', 'mod'],
  ],
  [
    ['TAB', 1.5, 'Tab', 'mod'],
    ['Q', 1, 'q'],
    ['W', 1, 'w'],
    ['E', 1, 'e'],
    ['R', 1, 'r'],
    ['T', 1, 't'],
    ['Y', 1, 'y'],
    ['U', 1, 'u'],
    ['I', 1, 'i'],
    ['O', 1, 'o'],
    ['P', 1, 'p'],
    ['[', 1, '['],
    [']', 1, ']'],
    ['\\', 1.5, '\\', 'mod'],
    ['PGUP', 1, 'PageUp', 'mod'],
  ],
  [
    ['CAPS', 1.75, 'CapsLock', 'mod'],
    ['A', 1, 'a'],
    ['S', 1, 's'],
    ['D', 1, 'd'],
    ['F', 1, 'f'],
    ['G', 1, 'g'],
    ['H', 1, 'h'],
    ['J', 1, 'j'],
    ['K', 1, 'k'],
    ['L', 1, 'l'],
    [';', 1, ';'],
    ["'", 1, "'"],
    ['ENTER', 2.25, 'Enter', 'accent'],
    ['PGDN', 1, 'PageDown', 'mod'],
  ],
  [
    ['SHIFT', 2.25, 'Shift', 'mod'],
    ['Z', 1, 'z'],
    ['X', 1, 'x'],
    ['C', 1, 'c'],
    ['V', 1, 'v'],
    ['B', 1, 'b'],
    ['N', 1, 'n'],
    ['M', 1, 'm'],
    [',', 1, ','],
    ['.', 1, '.'],
    ['/', 1, '/'],
    ['SHIFT', 1.75, 'ShiftR', 'mod'],
    ['▲', 1, 'ArrowUp', 'mod'],
    ['END', 1, 'End', 'mod'],
  ],
  [
    ['CTRL', 1.25, 'Control', 'mod'],
    ['WIN', 1.25, 'Meta', 'mod'],
    ['ALT', 1.25, 'Alt', 'mod'],
    ['', 6.25, ' ', 'space'],
    ['ALT', 1, 'AltR', 'mod'],
    ['FN', 1, 'Fn', 'mod'],
    ['CTRL', 1, 'ControlR', 'mod'],
    ['◄', 1, 'ArrowLeft', 'mod'],
    ['▼', 1, 'ArrowDown', 'mod'],
    ['►', 1, 'ArrowRight', 'mod'],
  ],
]

// Python source displayed and typed automatically inside the 3D monitor.
export const PYTHON_CODE_LINES = [
  '# api/views.py  —  Portfolio Full-Stack Service',
  'from rest_framework.views import APIView',
  'from rest_framework.response import Response',
  '',
  'class DeveloperProfile:',
  '    name = "Syed Ismail Methappa"',
  '    role = "Python Full-Stack Developer"',
  '    stack = ["Python", "Django", "React", "PostgreSQL"]',
  '',
  '    def build(self, idea: str) -> dict:',
  '        api = self.design_rest_api(idea)',
  '        ui = self.craft_interface(api)',
  '        return {"status": "shipped", "ui": ui}',
  '',
  'class PortfolioView(APIView):',
  '    def get(self, request):',
  '        dev = DeveloperProfile()',
  '        return Response(dev.build("production"))',
]

export const PYTHON_FULL_TEXT = PYTHON_CODE_LINES.join('\n')

// Map typed characters to physical key codes on our 65% mechanical board.
const CHAR_TO_KEY = {
  ' ': ' ',
  '\n': 'Enter',
  '"': "'",
  ':': ';',
  '{': '[',
  '}': ']',
  '(': '9',
  ')': '0',
  '_': '-',
  '>': '.',
  '<': ',',
  '?': '/',
  '!': '1',
  '@': '2',
  '#': '3',
  '$': '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '+': '=',
}

export function charToKeyCode(char) {
  if (!char) return ' '
  if (CHAR_TO_KEY[char]) return CHAR_TO_KEY[char]
  const lower = char.toLowerCase()
  if (/^[a-z0-9\-=[\]\\;',./]$/.test(lower)) return lower
  return ' '
}

export function needsShift(char) {
  return /^[A-Z"!@#$%^&*()_+{}|:"<>?~]$/.test(char)
}

// Compute flattened key definitions with exact local coordinates centered on board.
export function buildKeyLayout() {
  const maxUnits = 16
  const totalWidth = maxUnits * KEY_UNIT + (maxUnits - 1) * KEY_GAP
  const rowCount = KEYBOARD_ROWS.length
  const totalDepth = rowCount * KEY_UNIT + (rowCount - 1) * KEY_GAP

  // Sculpted Cherry-like profile heights and slight angle per row.
  const rowHeights = [0.056, 0.048, 0.044, 0.049, 0.046]
  const rowTilts = [0.1, 0.04, -0.02, -0.07, -0.03]

  const keys = []
  let index = 0

  KEYBOARD_ROWS.forEach((row, r) => {
    let cursor = -totalWidth / 2
    const z = -totalDepth / 2 + r * (KEY_UNIT + KEY_GAP) + KEY_UNIT / 2

    row.forEach(([legend, units, code, variant = 'alpha']) => {
      const width = units * KEY_UNIT + (units - 1) * KEY_GAP
      const x = cursor + width / 2
      cursor += width + KEY_GAP

      keys.push({
        id: `${code}-${index}`,
        index,
        row: r,
        legend,
        code,
        variant,
        units,
        width,
        depth: KEY_UNIT - 0.002,
        height: rowHeights[r],
        tilt: rowTilts[r],
        x,
        z,
      })
      index += 1
    })
  })

  return { keys, totalWidth, totalDepth }
}
