import { ACOUSTIC, DOORS, EXTERIOR, INTERIOR, PODS_X, WINDOWS } from './geometry'

const Chair = ({ x, y, w = 16, h = 12 }: { x: number; y: number; w?: number; h?: number }) => (
  <rect className="fx" x={x} y={y} width={w} height={h} rx={3} />
)

/** furniture that belongs to a bookable room — drawn inside its group so it can recolour with status */
export function RoomFurniture({ id }: { id: string }) {
  switch (id) {
    case 'team-whiteboard-1':
      return (
        <g className="plan-furn">
          <line className="fx-board" x1={30} y1={14} x2={210} y2={14} />
          <line className="fx-screen" x1={10} y1={60} x2={10} y2={132} />
          <rect className="fx" x={70} y={76} width={100} height={48} rx={2} />
          <Chair x={92} y={60} />
          <Chair x={132} y={60} />
          <Chair x={92} y={128} />
          <Chair x={132} y={128} />
          <Chair x={54} y={92} w={12} h={16} />
          <Chair x={174} y={92} w={12} h={16} />
          <text className="plan-note" x={120} y={28} textAnchor="middle">WHITEBOARD 4.5 M</text>
        </g>
      )
    case 'team-whiteboard-2':
      return (
        <g className="plan-furn">
          <line className="fx-board" x1={262} y1={14} x2={402} y2={14} />
          <line className="fx-screen" x1={414} y1={70} x2={414} y2={122} />
          <rect className="fx" x={292} y={80} width={80} height={40} rx={2} />
          <Chair x={308} y={64} />
          <Chair x={340} y={64} />
          <Chair x={308} y={124} />
          <Chair x={340} y={124} />
          <text className="plan-note" x={332} y={28} textAnchor="middle">WHITEBOARD</text>
        </g>
      )
    case 'duo-booth-1':
      return (
        <g className="plan-furn">
          <rect className="fx" x={436} y={8} width={112} height={24} rx={2} />
          <line className="fx-screen" x1={470} y1={14} x2={514} y2={14} />
          <line className="fx-board" x1={552} y1={44} x2={552} y2={100} />
          <Chair x={452} y={40} />
          <Chair x={500} y={40} />
        </g>
      )
    default: {
      const i = ['solo-pod-1', 'solo-pod-2', 'solo-pod-3'].indexOf(id)
      if (i < 0) return null
      const x = PODS_X[i]
      return (
        <g className="plan-furn">
          <rect className="fx" x={x + 6} y={452} width={84} height={22} rx={2} />
          <Chair x={x + 40} y={428} />
          {i === 1 ? (
            <line className="fx-screen" x1={x + 28} y1={458} x2={x + 68} y2={458} />
          ) : (
            <circle className="fx" cx={x + 78} cy={463} r={5} />
          )}
        </g>
      )
    }
  }
}

export function CommonAreas({ onCoffee, brew = 0 }: { onCoffee?: () => void; brew?: number }) {
  return (
    <g className="plan-common">
      {/* lockers */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} className="fx" x={540} y={128 + i * 15} width={14} height={15} />
      ))}
      <text className="plan-area" x={436} y={162}>LOCKERS</text>

      {/* pantry */}
      <rect className="fx" x={572} y={6} width={176} height={24} rx={1} />
      <circle className="fx" cx={598} cy={18} r={6} />
      <g
        className={onCoffee ? 'plan-coffee' : undefined}
        onClick={onCoffee}
        role={onCoffee ? 'button' : undefined}
        aria-label={onCoffee ? 'Coffee machine' : undefined}
      >
        <rect className="fx fx-solid" x={638} y={9} width={28} height={18} rx={2} />
        <circle className="fx" cx={652} cy={18} r={4} />
        <rect x={630} y={0} width={44} height={40} fill="transparent" />
      </g>
      <g key={brew} className={`plan-steam ${brew ? 'is-brewing' : ''}`} aria-hidden="true">
        <path d="M646 2 c-4 -6 4 -10 0 -16 c-4 -6 4 -10 0 -16" />
        <path d="M652 0 c-4 -6 4 -10 0 -16 c-4 -6 4 -10 0 -16" />
        <path d="M658 2 c-4 -6 4 -10 0 -16 c-4 -6 4 -10 0 -16" />
      </g>
      <circle className="fx" cx={688} cy={18} r={5} />
      <circle className="fx" cx={680} cy={112} r={22} />
      <circle className="fx" cx={680} cy={78} r={6} />
      <circle className="fx" cx={710} cy={128} r={6} />
      <circle className="fx" cx={650} cy={128} r={6} />
      <text className="plan-area" x={574} y={160}>PANTRY</text>
      <text className="plan-note" x={574} y={174}>FREE COFFEE + TEA</text>

      {/* corridor + silent threshold */}
      <text className="plan-area" x={60} y={236}>CORRIDOR</text>
      <line className="fx-dash" x1={8} y1={318} x2={328} y2={318} />
      <text className="plan-note" x={12} y={300}>SILENT ZONE · NO TALKING PAST THIS LINE</text>

      {/* lounge */}
      <path className="fx" d="M648 296 H712 V348 H694 V314 H648 Z" />
      <rect className="fx" x={420} y={438} width={132} height={30} rx={6} />
      <line className="fx" x1={426} y1={460} x2={546} y2={460} />
      <rect className="fx" x={398} y={392} width={28} height={28} rx={5} />
      <rect className="fx" x={546} y={392} width={28} height={28} rx={5} />
      <rect className="fx" x={456} y={398} width={60} height={24} rx={12} />
      <circle className="fx" cx={360} cy={294} r={10} />
      <path className="fx" d="M353 287 L367 301 M367 287 L353 301" />
      <circle className="fx" cx={620} cy={456} r={10} />
      <path className="fx" d="M613 449 L627 463 M627 449 L613 463" />
      <rect className="fx" x={344} y={396} width={16} height={30} rx={2} />
      <text className="plan-note" x={366} y={415}>WATER</text>
      <text className="plan-area" x={404} y={304}>LOUNGE · RECEPTION</text>

      {/* wc */}
      <ellipse className="fx" cx={738} cy={452} rx={10} ry={13} />
      <rect className="fx" x={728} y={464} width={20} height={10} rx={2} />
      <text className="plan-area" x={710} y={404}>WC</text>
    </g>
  )
}

export function Walls() {
  return (
    <g className="plan-walls">
      {EXTERIOR.map((d) => (
        <path key={d} className="wall wall--ext" d={d} pathLength={1} />
      ))}
      {INTERIOR.map((d) => (
        <path key={d} className="wall wall--int" d={d} pathLength={1} />
      ))}
      {ACOUSTIC.map((d) => (
        <path key={d} className="wall wall--acoustic" d={d} pathLength={1} />
      ))}
      {WINDOWS.map(([x1, y1, x2, y2]) => {
        const h = y1 === y2
        const o = [-4, 0, 4]
        return (
          <g key={`${x1}-${y1}`} className="plan-window">
            {o.map((k) =>
              h ? (
                <line key={k} x1={x1} y1={y1 + k} x2={x2} y2={y2 + k} />
              ) : (
                <line key={k} x1={x1 + k} y1={y1} x2={x2 + k} y2={y2} />
              ),
            )}
          </g>
        )
      })}
      {DOORS.map((d) => (
        <path key={d} className="door" d={d} pathLength={1} />
      ))}
    </g>
  )
}

/** architectural annotations around the footprint */
export function Annotations() {
  const top = [0, 240, 424, 560, 760]
  const left = [0, 192, 272, 480]
  const tick = (x: number, y: number) => <path key={`${x}-${y}`} d={`M${x - 4} ${y + 4} L${x + 4} ${y - 4}`} />
  return (
    <g className="plan-anno">
      <g className="dim">
        <line x1={0} y1={-40} x2={760} y2={-40} />
        {top.map((x) => (
          <line key={x} className="ext" x1={x} y1={-10} x2={x} y2={-48} />
        ))}
        {top.map((x) => tick(x, -40))}
        {top.slice(0, -1).map((x, i) => (
          <text key={x} x={(x + top[i + 1]) / 2} y={-48} textAnchor="middle">
            {((top[i + 1] - x) / 40).toFixed(2)}
          </text>
        ))}
        <line x1={0} y1={-70} x2={760} y2={-70} />
        {tick(0, -70)}
        {tick(760, -70)}
        <text x={380} y={-78} textAnchor="middle">19.00</text>

        <line x1={-36} y1={0} x2={-36} y2={480} />
        {left.map((y) => (
          <line key={y} className="ext" x1={-8} y1={y} x2={-44} y2={y} />
        ))}
        {left.map((y) => tick(-36, y))}
        {left.slice(0, -1).map((y, i) => {
          const cy = (y + left[i + 1]) / 2
          return (
            <text key={y} x={-44} y={cy} textAnchor="middle" transform={`rotate(-90 -44 ${cy})`}>
              {((left[i + 1] - y) / 40).toFixed(2)}
            </text>
          )
        })}
      </g>

      <g className="north" transform="translate(818 -62)">
        <circle r={15} />
        <path d="M0 -11 L5 7 L0 3 L-5 7 Z" />
        <text y={30} textAnchor="middle">N</text>
      </g>

      <g className="entry">
        <path d="M836 232 H778 M786 226 L778 232 L786 238" />
        <text x={826} y={256} transform="rotate(90 826 256)">ENTRY · KOSTAVA ST</text>
      </g>

      <g className="scale" transform="translate(0 514)">
        <rect className="on" x={0} y={0} width={40} height={6} />
        <rect x={40} y={0} width={40} height={6} />
        <rect className="on" x={80} y={0} width={120} height={6} />
        <text x={0} y={22}>0</text>
        <text x={40} y={22}>1</text>
        <text x={80} y={22}>2</text>
        <text x={200} y={22} textAnchor="end">5 M</text>
        <text x={232} y={6}>1:100 · GROUND FLOOR · A-101</text>
      </g>
    </g>
  )
}
