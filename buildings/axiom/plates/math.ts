/** 用浏览器原生 MathML 排版一个小型 TeX 子集，未知指令会指明位置。 */
const symbols: Record<string, string> = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ϵ",
  varepsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  pi: "π",
  rho: "ρ",
  sigma: "σ",
  tau: "τ",
  upsilon: "υ",
  phi: "ϕ",
  varphi: "φ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Gamma: "Γ",
  Delta: "Δ",
  Theta: "Θ",
  Lambda: "Λ",
  Xi: "Ξ",
  Pi: "Π",
  Sigma: "Σ",
  Phi: "Φ",
  Psi: "Ψ",
  Omega: "Ω",
  ell: "ℓ",
  partial: "∂",
  infty: "∞",
  times: "×",
  cdot: "·",
  div: "÷",
  pm: "±",
  le: "≤",
  ge: "≥",
  ne: "≠",
  approx: "≈",
  to: "→",
  int: "∫",
  oint: "∮",
  sum: "∑",
  prod: "∏",
  degree: "°",
}

export function escapeText(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

export function mathML(input: string) {
  const tokens = input.match(/\\[a-zA-Z]+|\\.|[0-9]+(?:\.[0-9]+)?|\S/gu) ?? []
  let i = 0
  function atom(): string {
    const token = tokens[i++]
    if (!token || token === "}" || token === "^" || token === "_") throw Error("缺少表达式：" + input)
    if (token === "{") {
      const result = sequence()
      if (tokens[i++] !== "}") throw Error("缺少 }：" + input)
      return result
    }
    if (token === "\\frac") return "<mfrac>" + atom() + atom() + "</mfrac>"
    if (token === "\\sqrt") return "<msqrt>" + atom() + "</msqrt>"
    if (token === "\\dot" || token === "\\ddot" || token === "\\bar") {
      const mark = token === "\\dot" ? "˙" : token === "\\ddot" ? "¨" : "¯"
      return '<mover accent="true">' + atom() + "<mo>" + mark + "</mo></mover>"
    }
    if (token === "\\mathrm" || token === "\\text") {
      if (tokens[i++] !== "{") throw Error("缺少 {：" + token)
      let label = ""
      while (i < tokens.length && tokens[i] !== "}") label += tokens[i++]
      if (tokens[i++] !== "}") throw Error("缺少 }：" + input)
      return "<mtext>" + escapeText(label) + "</mtext>"
    }
    if (token === "\\," || token === "\\;" || token === "\\quad")
      return '<mspace width="' + (token === "\\quad" ? 1 : token === "\\," ? 0.16 : 0.28) + 'em"/>'
    if (token === "\\left" || token === "\\right") return atom()
    if (/^\\(sin|cos|tan|arctan|ln|log|exp|max|min)$/.test(token)) return "<mi>" + token.slice(1) + "</mi>"
    let value = token
    if (value.startsWith("\\")) {
      const command = value.slice(1)
      if (!Object.hasOwn(symbols, command)) throw Error("暂不支持 " + value + "，可改为 SVG 图")
      value = symbols[command]
    }
    const tag = /^\d/.test(value) ? "mn" : /^\p{L}$/u.test(value) ? "mi" : "mo"
    return "<" + tag + ">" + escapeText(value === "-" ? "−" : value) + "</" + tag + ">"
  }
  function sequence() {
    let expr = ""
    while (i < tokens.length && tokens[i] !== "}") {
      const base = atom()
      let sub = "",
        sup = ""
      while (tokens[i] === "_" || tokens[i] === "^") {
        const side = tokens[i++]
        if (side === "_" ? sub : sup) throw Error("重复上下标：" + input)
        if (side === "_") sub = atom()
        else sup = atom()
      }
      const tag = sub && sup ? "msubsup" : sub ? "msub" : sup ? "msup" : ""
      expr += tag ? "<" + tag + ">" + base + sub + sup + "</" + tag + ">" : base
    }
    return "<mrow>" + expr + "</mrow>"
  }
  const result = sequence()
  if (i !== tokens.length) throw Error("多余的 }：" + input)
  return '<math display="block">' + result + "</math>"
}
