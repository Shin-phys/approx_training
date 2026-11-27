// 基本型カードの内容（解説モード）。文章中の数式は $...$ ではさむ。

export type BasicId = 'B1' | 'B2' | 'B3' | 'B4'

export type StepLabel = '式' | '括り出し' | '展開' | '次数' | '結果'

export type Scene = {
  id: string
  title: string
  level: '基礎' | '発展'
  steps: { label: StepLabel; text: string }[]
}

/** 精度グラフの設定（B1〜B3） */
export type PlotSpec = {
  /** 横軸の文字（TeX） */
  varTex: string
  range: [number, number]
  /** 横軸を角度として度も表示する */
  angle?: boolean
  /** 切りかえられる式（B1 なら指数 n、B2 なら sin／tan） */
  variants: {
    key: string
    /** 切りかえボタンの表示（TeX） */
    label: string
    truthTex: string
    approxTex: string
    truth: (x: number) => number
    approx: (x: number) => number
    /** 比較用：1つ低い次数で止めた近似（B3 の cosθ ≒ 1 など） */
    lower?: { tex: string; f: (x: number) => number }
  }[]
}

export type Basic = {
  id: BasicId
  name: string
  /** 基本型（TeX） */
  formula: string
  /** 成り立つ条件（TeX） */
  cond: string
  /** しくみ（段落の配列） */
  intro: string[]
  /** 数値の例（表） */
  example?: { head: [string, string, string]; rows: [string, string, string][] }
  plot?: PlotSpec
  scenes: Scene[]
}

const pow = (n: number) => (x: number) => Math.pow(1 + x, n)
const lin = (n: number) => (x: number) => 1 + n * x

export const BASICS: Basic[] = [
  {
    id: 'B1',
    name: '累乗の近似',
    formula: '(1+x)^n \\fallingdotseq 1+nx',
    cond: '|x| \\ll 1',
    intro: [
      '$(1+x)^2 = 1 + 2x + x^2$ です。$x = 0.1$ なら $2x = 0.2$ に対して $x^2 = 0.01$。$x$ が小さいほど $x^2$ はもっと小さくなるので、落としても答えはほとんど変わりません。',
      '$n$ が負の数や分数でも、$|x| \\ll 1$ なら $(1+x)^n \\fallingdotseq 1 + nx$ が成り立ちます。$\\sqrt{1+x}$ は $n = \\frac{1}{2}$、$\\frac{1}{1+x}$ は $n = -1$ です。',
      'グラフでは、$x = 0$ の近くで曲線と直線が重なっています。直線 $y = 1 + nx$ は、曲線の $x = 0$ での接線です。',
    ],
    example: {
      head: ['$x$', '$(1+x)^2$', '$1+2x$'],
      rows: [
        ['$0.1$', '$1.21$', '$1.2$'],
        ['$0.01$', '$1.0201$', '$1.02$'],
        ['$0.001$', '$1.002001$', '$1.002$'],
      ],
    },
    plot: {
      varTex: 'x',
      range: [-0.5, 0.5],
      variants: [
        { key: '2', label: 'n=2', truthTex: '(1+x)^2', approxTex: '1+2x', truth: pow(2), approx: lin(2) },
        { key: '3', label: 'n=3', truthTex: '(1+x)^3', approxTex: '1+3x', truth: pow(3), approx: lin(3) },
        { key: '-1', label: 'n=-1', truthTex: '\\frac{1}{1+x}', approxTex: '1-x', truth: pow(-1), approx: lin(-1) },
        { key: '-2', label: 'n=-2', truthTex: '\\frac{1}{(1+x)^2}', approxTex: '1-2x', truth: pow(-2), approx: lin(-2) },
        { key: '1/2', label: 'n=\\frac{1}{2}', truthTex: '\\sqrt{1+x}', approxTex: '1+\\frac{x}{2}', truth: pow(0.5), approx: lin(0.5) },
        { key: '-1/2', label: 'n=-\\frac{1}{2}', truthTex: '\\frac{1}{\\sqrt{1+x}}', approxTex: '1-\\frac{x}{2}', truth: pow(-0.5), approx: lin(-0.5) },
      ],
    },
    scenes: [
      {
        id: 'M1',
        title: '高さ $h$ での重力加速度',
        level: '基礎',
        steps: [
          { label: '式', text: '地表から高さ $h$ での重力加速度は $g\' = \\frac{GM}{(R+h)^2}$。地表では $g = \\frac{GM}{R^2}$。' },
          { label: '括り出し', text: '大きい量 $R$ で括って $(1+\\text{小さい量})$ の形にする：$g\' = \\frac{GM}{R^2}\\left(1+\\frac{h}{R}\\right)^{-2}$' },
          { label: '展開', text: '$n = -2$、小さい量 $\\frac{h}{R}$：$\\left(1+\\frac{h}{R}\\right)^{-2} \\fallingdotseq 1 - \\frac{2h}{R}$' },
          { label: '次数', text: '0次の項 $1$ が残るので、補正は $\\frac{h}{R}$ の1次まででよい。' },
          { label: '結果', text: '$g\' \\fallingdotseq g\\left(1 - \\frac{2h}{R}\\right)$。高さ $h$ だけ上がると、$g$ は $\\frac{2h}{R}$ の割合で小さくなる。' },
        ],
      },
      {
        id: 'T1',
        title: '固体の体膨張',
        level: '基礎',
        steps: [
          { label: '式', text: '温度が $\\Delta T$ 上がると、長さは $1+\\alpha\\Delta T$ 倍（$\\alpha$：線膨張率）。体積は $V = V_0(1+\\alpha\\Delta T)^3$。' },
          { label: '括り出し', text: 'すでに $(1+\\text{小さい量})$ の形。小さい量は $\\alpha\\Delta T$（金属の $\\alpha$ は $10^{-5}$ /K 程度なので、100 K 上げても $10^{-3}$ 程度）。' },
          { label: '展開', text: '$(1+\\alpha\\Delta T)^3 \\fallingdotseq 1 + 3\\alpha\\Delta T$' },
          { label: '次数', text: '1次まで。$(\\alpha\\Delta T)^2$ は $10^{-6}$ 程度で無視できる。' },
          { label: '結果', text: '$V \\fallingdotseq V_0(1 + 3\\alpha\\Delta T)$。体膨張率は線膨張率のおよそ3倍。' },
        ],
      },
      {
        id: 'W3',
        title: 'ニュートンリングの空気層の厚さ',
        level: '基礎',
        steps: [
          { label: '式', text: '半径 $R$ のレンズの球面と平面ガラスの間の空気層の厚さは、中心から $r$ の位置で $d = R - \\sqrt{R^2 - r^2}$。' },
          { label: '括り出し', text: '大きい量 $R$ で括る：$\\sqrt{R^2-r^2} = R\\sqrt{1-\\left(\\frac{r}{R}\\right)^2}$' },
          { label: '展開', text: '$n = \\frac{1}{2}$、小さい量 $-\\left(\\frac{r}{R}\\right)^2$：$\\sqrt{1-\\left(\\frac{r}{R}\\right)^2} \\fallingdotseq 1 - \\frac{r^2}{2R^2}$' },
          { label: '次数', text: '$R - R$ で0次の項が打ち消し合うので、$\\frac{r^2}{R^2}$ の項が答えそのものになる。この項を落とすと $d = 0$ になってしまう。' },
          { label: '結果', text: '$d \\fallingdotseq \\frac{r^2}{2R}$' },
        ],
      },
    ],
  },
  {
    id: 'B2',
    name: 'sin・tan の近似',
    formula: '\\sin\\theta \\fallingdotseq \\tan\\theta \\fallingdotseq \\theta',
    cond: '|\\theta| \\ll 1',
    intro: [
      '半径1の円で、中心角 $\\theta$（ラジアン）に対する弧の長さは $\\theta$、高さは $\\sin\\theta$、接線の長さは $\\tan\\theta$ です。',
      '$\\theta$ が小さいと、この3つの長さはほぼ等しくなります。だから $\\sin\\theta \\fallingdotseq \\tan\\theta \\fallingdotseq \\theta$。',
      '角は必ずラジアンで使います。$5^\\circ$ なら $\\theta = 0.087$ です。',
    ],
    example: {
      head: ['$\\theta$', '$\\sin\\theta$', '$\\tan\\theta$'],
      rows: [
        ['$0.1\\ (5.7^\\circ)$', '$0.0998$', '$0.1003$'],
        ['$0.2\\ (11.5^\\circ)$', '$0.1987$', '$0.2027$'],
        ['$0.5\\ (28.6^\\circ)$', '$0.479$', '$0.546$'],
      ],
    },
    plot: {
      varTex: '\\theta',
      range: [-1, 1],
      angle: true,
      variants: [
        { key: 'sin', label: '\\sin\\theta', truthTex: '\\sin\\theta', approxTex: '\\theta', truth: Math.sin, approx: (x) => x },
        { key: 'tan', label: '\\tan\\theta', truthTex: '\\tan\\theta', approxTex: '\\theta', truth: Math.tan, approx: (x) => x },
      ],
    },
    scenes: [
      {
        id: 'M3',
        title: '単振り子の周期',
        level: '基礎',
        steps: [
          { label: '式', text: '長さ $L$ の振り子が角 $\\theta$ だけ振れたとき、軌道の接線方向の力は $F = -mg\\sin\\theta$。' },
          { label: '括り出し', text: '小さい量は $\\theta$。弧に沿った変位 $x = L\\theta$ を使うと $\\theta = \\frac{x}{L}$。' },
          { label: '展開', text: '$\\sin\\theta \\fallingdotseq \\theta = \\frac{x}{L}$' },
          { label: '次数', text: '1次まで。力が $x$ に比例すれば単振動になる。' },
          { label: '結果', text: '$F \\fallingdotseq -\\frac{mg}{L}x$。単振動で、周期 $T = 2\\pi\\sqrt{\\frac{L}{g}}$。' },
        ],
      },
      {
        id: 'W2',
        title: '回折格子の明線の位置',
        level: '基礎',
        steps: [
          { label: '式', text: '格子定数 $d$ の回折格子で、明線の条件は $d\\sin\\theta = m\\lambda$。距離 $L$ のスクリーン上の位置は $x = L\\tan\\theta$。' },
          { label: '括り出し', text: '$x \\ll L$ のとき、小さい量は $\\theta$。' },
          { label: '展開', text: '$\\sin\\theta \\fallingdotseq \\tan\\theta = \\frac{x}{L}$' },
          { label: '次数', text: '1次まで。$\\sin\\theta$ と $\\tan\\theta$ の差は $\\theta^3$ の程度。' },
          { label: '結果', text: '$x \\fallingdotseq \\frac{mL\\lambda}{d}$。明線は等間隔に並ぶ。' },
        ],
      },
      {
        id: 'W4',
        title: '真上から見た見かけの深さ',
        level: '基礎',
        steps: [
          { label: '式', text: '屈折率 $n$ の水中、深さ $h$ の物体を見る。水中の角 $\\theta_1$、空気中の角 $\\theta_2$ として $n\\sin\\theta_1 = \\sin\\theta_2$。水平方向のずれが等しいので $h\\tan\\theta_1 = h\'\\tan\\theta_2$。' },
          { label: '括り出し', text: '真上近くから見るので、$\\theta_1$、$\\theta_2$ が小さい量。' },
          { label: '展開', text: '$\\sin \\fallingdotseq \\tan \\fallingdotseq \\theta$ を使うと $n\\theta_1 = \\theta_2$、$h\\theta_1 = h\'\\theta_2$。' },
          { label: '次数', text: '1次まで。2つの式を割り算すると角が消える。' },
          { label: '結果', text: '$h\' \\fallingdotseq \\frac{h}{n}$' },
        ],
      },
    ],
  },
  {
    id: 'B3',
    name: 'cos の近似',
    formula: '\\cos\\theta \\fallingdotseq 1-\\frac{\\theta^2}{2}',
    cond: '|\\theta| \\ll 1',
    intro: [
      '$\\cos\\theta = 1 - 2\\sin^2\\frac{\\theta}{2}$ に $\\sin\\frac{\\theta}{2} \\fallingdotseq \\frac{\\theta}{2}$ を使うと、$\\cos\\theta \\fallingdotseq 1 - 2\\left(\\frac{\\theta}{2}\\right)^2 = 1 - \\frac{\\theta^2}{2}$。',
      '$\\cos\\theta$ には1次の項がありません。$\\cos\\theta \\fallingdotseq 1$ で止めると、$1 - \\cos\\theta$ を求める場面で答えが $0$ になってしまいます。だから2次まで残します。',
      'グラフの点線は $\\cos\\theta \\fallingdotseq 1$ で止めた場合です。2次まで残すと、ずっと広い範囲で合います。',
    ],
    example: {
      head: ['$\\theta$', '$1-\\cos\\theta$', '$\\frac{\\theta^2}{2}$'],
      rows: [
        ['$0.1$', '$0.004996$', '$0.005$'],
        ['$0.2$', '$0.01993$', '$0.02$'],
        ['$0.5$', '$0.1224$', '$0.125$'],
      ],
    },
    plot: {
      varTex: '\\theta',
      range: [-1.2, 1.2],
      angle: true,
      variants: [
        {
          key: 'cos',
          label: '\\cos\\theta',
          truthTex: '\\cos\\theta',
          approxTex: '1-\\frac{\\theta^2}{2}',
          truth: Math.cos,
          approx: (x) => 1 - (x * x) / 2,
          lower: { tex: '1', f: () => 1 },
        },
      ],
    },
    scenes: [
      {
        id: 'M4',
        title: '振り子のおもりの高さ',
        level: '基礎',
        steps: [
          { label: '式', text: '最下点から測ったおもりの高さは $h = L - L\\cos\\theta = L(1-\\cos\\theta)$。' },
          { label: '括り出し', text: '小さい量は $\\theta$。' },
          { label: '展開', text: '$\\cos\\theta \\fallingdotseq 1 - \\frac{\\theta^2}{2}$' },
          { label: '次数', text: '$\\cos\\theta \\fallingdotseq 1$ で止めると $h = 0$ になってしまう。1次の項がないので2次まで残す。' },
          { label: '結果', text: '$h \\fallingdotseq \\frac{L\\theta^2}{2}$' },
        ],
      },
      {
        id: 'M4b',
        title: '振り子の位置エネルギー',
        level: '基礎',
        steps: [
          { label: '式', text: '$U = mgL(1-\\cos\\theta)$。弧に沿った変位は $x = L\\theta$。' },
          { label: '括り出し', text: '小さい量は $\\theta = \\frac{x}{L}$。' },
          { label: '展開', text: '$1-\\cos\\theta \\fallingdotseq \\frac{\\theta^2}{2} = \\frac{x^2}{2L^2}$' },
          { label: '次数', text: '2次まで（1次の項はない）。' },
          { label: '結果', text: '$U \\fallingdotseq \\frac{1}{2}\\cdot\\frac{mg}{L}x^2$。ばね定数 $k = \\frac{mg}{L}$ のばねと同じ形になり、単振り子の周期の結果と一致する。' },
        ],
      },
    ],
  },
  {
    id: 'B4',
    name: '積の近似',
    formula: '(1+a)(1+b) \\fallingdotseq 1+a+b',
    cond: '|a|, |b| \\ll 1',
    intro: [
      '$(1+a)(1+b) = 1 + a + b + ab$ です。$a$、$b$ が小さいと、積 $ab$ はさらに小さい（2次の微小量）ので落とします。',
      '図の長方形の面積で考えると、右上の小さな長方形が $ab$ です。$a$、$b$ を小さくするほど、この部分は目立たなくなります。',
      '割り算は $\\frac{1}{1+b} \\fallingdotseq 1-b$ を使ってかけ算に直すと、$\\frac{1+a}{1+b} \\fallingdotseq 1+a-b$ です。',
    ],
    example: {
      head: ['$a,\\ b$', '$(1+a)(1+b)$', '$1+a+b$'],
      rows: [
        ['$0.1,\\ 0.2$', '$1.32$', '$1.3$'],
        ['$0.01,\\ 0.02$', '$1.0302$', '$1.03$'],
      ],
    },
    scenes: [
      {
        id: 'E0',
        title: '電圧と電流が少し変わったときの電力',
        level: '基礎',
        steps: [
          { label: '式', text: '電力は $P = VI$。電圧が $V_0(1+a)$、電流が $I_0(1+b)$ に変わると $P = V_0I_0(1+a)(1+b)$。' },
          { label: '括り出し', text: 'すでに $(1+\\text{小さい量})$ の積の形。小さい量は $a$ と $b$。' },
          { label: '展開', text: '$(1+a)(1+b) \\fallingdotseq 1 + a + b$' },
          { label: '次数', text: '1次まで。$ab$ は2次の微小量なので落とす。' },
          { label: '結果', text: '$P \\fallingdotseq P_0(1+a+b)$。電圧が1%、電流が2%増えると、電力は約3%増える。' },
        ],
      },
      {
        id: 'W5',
        title: 'ドップラー効果（速さが音速より十分小さい）',
        level: '発展',
        steps: [
          { label: '式', text: '音源が速さ $v$ で近づき、観測者が速さ $u$ で近づくとき $f\' = \\frac{V+u}{V-v}f$。' },
          { label: '括り出し', text: '大きい量 $V$ で分子・分母を割る：$f\' = \\left(1+\\frac{u}{V}\\right)\\left(1-\\frac{v}{V}\\right)^{-1}f$' },
          { label: '展開', text: '$\\left(1-\\frac{v}{V}\\right)^{-1} \\fallingdotseq 1+\\frac{v}{V}$（累乗の近似）。積は $\\left(1+\\frac{u}{V}\\right)\\left(1+\\frac{v}{V}\\right) \\fallingdotseq 1 + \\frac{u+v}{V}$（積の近似）。' },
          { label: '次数', text: '1次まで。$\\frac{uv}{V^2}$ は2次の微小量なので落とす。' },
          { label: '結果', text: '$f\' \\fallingdotseq \\left(1 + \\frac{u+v}{V}\\right)f$。近づく速さの和だけで決まる。' },
        ],
      },
    ],
  },
]

export const BASIC_BY_ID: Record<BasicId, Basic> = Object.fromEntries(BASICS.map((b) => [b.id, b])) as Record<BasicId, Basic>
