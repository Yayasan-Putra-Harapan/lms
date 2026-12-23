import * as React from "react"
import { ChevronDown, ChevronUp, Sigma } from "lucide-react"

interface SymbolItem {
  value: string
  label: string
}

interface SymbolCategory {
  id: string
  name: string
  items: SymbolItem[]
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  "−": "⁻",
  "=": "⁼",
  "(": "⁽",
  ")": "⁾",
  n: "ⁿ",
  i: "ⁱ",
  x: "ˣ",
  y: "ʸ",
  a: "ᵃ",
  b: "ᵇ",
  c: "ᶜ",
  d: "ᵈ",
  e: "ᵉ",
  k: "ᵏ",
  m: "ᵐ",
  t: "ᵗ",
}

const SUBSCRIPT_MAP: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
  "−": "₋",
  "=": "₌",
  "(": "₍",
  ")": "₎",
  a: "ₐ",
  e: "ₑ",
  i: "ᵢ",
  k: "ₖ",
  m: "ₘ",
  n: "ₙ",
  o: "ₒ",
  p: "ₚ",
  t: "ₜ",
  x: "ₓ",
}

function toSuperscript(input: string): string {
  return Array.from(input)
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? SUPERSCRIPT_MAP[ch.toLowerCase()] ?? ch)
    .join("")
}

function toSubscript(input: string): string {
  return Array.from(input)
    .map((ch) => SUBSCRIPT_MAP[ch] ?? SUBSCRIPT_MAP[ch.toLowerCase()] ?? ch)
    .join("")
}

function buildFraction(numerator: string, denominator: string): string {
  const num = numerator.trim()
  const den = denominator.trim()
  if (!num || !den) return ""

  const canSuper = Array.from(num).every(
    (ch) => SUPERSCRIPT_MAP[ch] !== undefined || SUPERSCRIPT_MAP[ch.toLowerCase()] !== undefined || ch === " "
  )
  const canSub = Array.from(den).every(
    (ch) => SUBSCRIPT_MAP[ch] !== undefined || SUBSCRIPT_MAP[ch.toLowerCase()] !== undefined || ch === " "
  )

  if (canSuper && canSub) {
    return `${toSuperscript(num)}⁄${toSubscript(den)}`
  }

  return `(${num})/(${den})`
}

const SYMBOL_CATEGORIES: SymbolCategory[] = [
  {
    id: "basic",
    name: "Dasar",
    items: [
      { value: "+", label: "Tambah" },
      { value: "−", label: "Kurang" },
      { value: "×", label: "Kali" },
      { value: "÷", label: "Bagi" },
      { value: "=", label: "Sama dengan" },
      { value: "≠", label: "Tidak sama dengan" },
      { value: "<", label: "Kurang dari" },
      { value: ">", label: "Lebih dari" },
      { value: "≤", label: "Kurang dari atau sama dengan" },
      { value: "≥", label: "Lebih dari atau sama dengan" },
      { value: "±", label: "Plus minus" },
      { value: "≈", label: "Hampir sama dengan" },
      { value: "≡", label: "Ekuivalen / kongruen" },
      { value: "%", label: "Persen" },
      { value: "·", label: "Titik kali" },
      { value: "∞", label: "Tak hingga" },
      { value: "∴", label: "Jadi / oleh karena itu" },
      { value: "∵", label: "Karena" },
    ],
  },
  {
    id: "powers",
    name: "Pangkat & Pecahan",
    items: [
      { value: "√", label: "Akar kuadrat" },
      { value: "∛", label: "Akar pangkat tiga" },
      { value: "∜", label: "Akar pangkat empat" },
      { value: "⁰", label: "Pangkat 0" },
      { value: "¹", label: "Pangkat 1" },
      { value: "²", label: "Kuadrat (pangkat 2)" },
      { value: "³", label: "Kubik (pangkat 3)" },
      { value: "⁴", label: "Pangkat 4" },
      { value: "⁵", label: "Pangkat 5" },
      { value: "ⁿ", label: "Pangkat n" },
      { value: "⁻", label: "Pangkat negatif" },
      { value: "₀", label: "Indeks bawah 0" },
      { value: "₁", label: "Indeks bawah 1" },
      { value: "₂", label: "Indeks bawah 2" },
      { value: "₃", label: "Indeks bawah 3" },
      { value: "½", label: "Setengah (1/2)" },
      { value: "⅓", label: "Sepertiga (1/3)" },
      { value: "¼", label: "Seperempat (1/4)" },
      { value: "⅔", label: "Dua pertiga (2/3)" },
      { value: "¾", label: "Tiga perempat (3/4)" },
      { value: "⅕", label: "Seperlima (1/5)" },
      { value: "⅛", label: "Seperdelapan (1/8)" },
    ],
  },
  {
    id: "geometry",
    name: "Geometri & Yunani",
    items: [
      { value: "°", label: "Derajat" },
      { value: "∠", label: "Sudut" },
      { value: "△", label: "Segitiga" },
      { value: "⊥", label: "Tegak lurus" },
      { value: "∥", label: "Sejajar" },
      { value: "≅", label: "Kongruen" },
      { value: "∼", label: "Sebangun" },
      { value: "π", label: "Pi" },
      { value: "α", label: "Alfa" },
      { value: "β", label: "Beta" },
      { value: "γ", label: "Gamma" },
      { value: "θ", label: "Teta" },
      { value: "λ", label: "Lambda" },
      { value: "μ", label: "Mu" },
      { value: "σ", label: "Sigma kecil" },
      { value: "φ", label: "Fi" },
      { value: "ω", label: "Omega kecil" },
      { value: "Δ", label: "Delta" },
      { value: "Σ", label: "Sigma besar" },
      { value: "Ω", label: "Omega besar" },
    ],
  },
  {
    id: "calculus",
    name: "Himpunan & Kalkulus",
    items: [
      { value: "∈", label: "Elemen dari" },
      { value: "∉", label: "Bukan elemen dari" },
      { value: "⊂", label: "Himpunan bagian sejati" },
      { value: "⊃", label: "Superset sejati" },
      { value: "⊆", label: "Himpunan bagian" },
      { value: "⊇", label: "Superset" },
      { value: "∪", label: "Gabungan" },
      { value: "∩", label: "Irisan" },
      { value: "∅", label: "Himpunan kosong" },
      { value: "∀", label: "Untuk semua" },
      { value: "∃", label: "Terdapat" },
      { value: "→", label: "Panah kanan" },
      { value: "⇒", label: "Implikasi (maka)" },
      { value: "⇔", label: "Biimplikasi (jika dan hanya jika)" },
      { value: "∑", label: "Sigma (penjumlahan)" },
      { value: "∏", label: "Produk (perkalian)" },
      { value: "∫", label: "Integral" },
      { value: "∂", label: "Turunan parsial" },
    ],
  },
]

const QUICK_SYMBOLS: SymbolItem[] = [
  { value: "×", label: "Kali" },
  { value: "÷", label: "Bagi" },
  { value: "≠", label: "Tidak sama dengan" },
  { value: "≤", label: "Kurang dari atau sama dengan" },
  { value: "≥", label: "Lebih dari atau sama dengan" },
  { value: "±", label: "Plus minus" },
  { value: "√", label: "Akar kuadrat" },
  { value: "²", label: "Kuadrat" },
  { value: "³", label: "Kubik" },
  { value: "π", label: "Pi" },
  { value: "°", label: "Derajat" },
  { value: "½", label: "Setengah (1/2)" },
]

interface MathSymbolToolbarProps {
  onInsert: (symbol: string) => void
}

export function MathSymbolToolbar({ onInsert }: MathSymbolToolbarProps) {
  const [expanded, setExpanded] = React.useState(false)
  const [activeCategory, setActiveCategory] = React.useState<string>("dynamic")

  // Dynamic builder states
  const [powerInput, setPowerInput] = React.useState("")
  const [subInput, setSubInput] = React.useState("")
  const [numInput, setNumInput] = React.useState("")
  const [denInput, setDenInput] = React.useState("")

  const currentCategory = SYMBOL_CATEGORIES.find((cat) => cat.id === activeCategory)

  const powerPreview = powerInput ? toSuperscript(powerInput) : ""
  const subPreview = subInput ? toSubscript(subInput) : ""
  const fractionPreview = buildFraction(numInput, denInput)

  const handleInsertPower = () => {
    if (!powerPreview) return
    onInsert(powerPreview)
    setPowerInput("")
  }

  const handleInsertSub = () => {
    if (!subPreview) return
    onInsert(subPreview)
    setSubInput("")
  }

  const handleInsertFraction = () => {
    if (!fractionPreview) return
    onInsert(fractionPreview)
    setNumInput("")
    setDenInput("")
  }

  return (
    <div className="rounded-lg border border-border/80 bg-muted/25 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground mr-1">
            <Sigma className="size-3.5 text-primary" />
            <span className="hidden sm:inline">Simbol:</span>
          </span>
          {QUICK_SYMBOLS.map((sym) => (
            <button
              key={sym.value}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsert(sym.value)}
              title={`${sym.label} (${sym.value})`}
              className="min-w-7 h-7 px-1.5 rounded-md border border-border/70 bg-card text-foreground text-xs font-medium hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
            >
              {sym.value}
            </button>
          ))}
        </div>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
        >
          <span>{expanded ? "Tutup" : "Pangkat / Pecahan & Lainnya"}</span>
          {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border/70 bg-card/60 px-2.5 py-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveCategory("dynamic")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                activeCategory === "dynamic"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
              }`}
            >
              Pangkat / Pecahan Dinamis
            </button>
            {SYMBOL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {activeCategory === "dynamic" ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Superscript / Pangkat Bebas */}
              <div className="rounded-lg border border-border/70 bg-card p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">Pangkat (xⁿ)</span>
                  {powerPreview && (
                    <span className="text-xs font-semibold text-primary">x{powerPreview}</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="cth: 999 atau 2n+1"
                    value={powerInput}
                    onChange={(e) => setPowerInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleInsertPower()
                      }
                    }}
                    className="min-w-0 flex-1 h-7 px-2 text-xs rounded-md border border-input bg-background"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleInsertPower}
                    disabled={!powerPreview}
                    className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[11px] font-medium hover:bg-primary/90 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Sisip
                  </button>
                </div>
              </div>

              {/* Subscript / Indeks Bawah Bebas */}
              <div className="rounded-lg border border-border/70 bg-card p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">Indeks Bawah (xₙ)</span>
                  {subPreview && (
                    <span className="text-xs font-semibold text-primary">x{subPreview}</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="cth: 12 atau n+1"
                    value={subInput}
                    onChange={(e) => setSubInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleInsertSub()
                      }
                    }}
                    className="min-w-0 flex-1 h-7 px-2 text-xs rounded-md border border-input bg-background"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleInsertSub}
                    disabled={!subPreview}
                    className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[11px] font-medium hover:bg-primary/90 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Sisip
                  </button>
                </div>
              </div>

              {/* Dynamic Fraction */}
              <div className="rounded-lg border border-border/70 bg-card p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">Pecahan (a⁄b)</span>
                  {fractionPreview && (
                    <span className="text-xs font-semibold text-primary">{fractionPreview}</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Atas"
                    value={numInput}
                    onChange={(e) => setNumInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleInsertFraction()
                      }
                    }}
                    className="min-w-0 flex-1 h-7 px-2 text-xs rounded-md border border-input bg-background"
                  />
                  <span className="text-xs font-semibold text-muted-foreground">/</span>
                  <input
                    type="text"
                    placeholder="Bawah"
                    value={denInput}
                    onChange={(e) => setDenInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleInsertFraction()
                      }
                    }}
                    className="min-w-0 flex-1 h-7 px-2 text-xs rounded-md border border-input bg-background"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleInsertFraction}
                    disabled={!fractionPreview}
                    className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[11px] font-medium hover:bg-primary/90 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Sisip
                  </button>
                </div>
              </div>
            </div>
          ) : (
            currentCategory && (
              <div className="flex flex-wrap gap-1">
                {currentCategory.items.map((sym) => (
                  <button
                    key={`${currentCategory.id}-${sym.value}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onInsert(sym.value)}
                    title={`${sym.label} (${sym.value})`}
                    className="min-w-8 h-8 px-2 rounded-md border border-border/70 bg-card text-foreground text-sm hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                  >
                    {sym.value}
                  </button>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
