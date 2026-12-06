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

export function CommonAreas() {
  return (
    <g className="plan-common">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} className="fx" x={540} y={128 + i * 15} width={14} height={15} />
      ))}
      <rect className="fx" x={572} y={6} width={176} height={24} rx={1} />
      <circle className="fx" cx={598} cy={18} r={6} />
      <rect className="fx fx-solid" x={638} y={9} width={28} height={18} rx={2} />
      <circle className="fx" cx={688} cy={18} r={5} />
      <circle className="fx" cx={680} cy={112} r={22} />
      <circle className="fx" cx={680} cy={78} r={6} />
      <circle className="fx" cx={710} cy={128} r={6} />
      <circle className="fx" cx={650} cy={128} r={6} />
      <line className="fx-dash" x1={8} y1={318} x2={328} y2={318} />
      <path className="fx" d="M648 296 H712 V348 H694 V314 H648 Z" />
      <rect className="fx" x={420} y={438} width={132} height={30} rx={6} />
      <line className="fx" x1={426} y1={460} x2={546} y2={460} />
      <rect className="fx" x={398} y={392} width={28} height={28} rx={5} />
      <rect className="fx" x={546} y={392} width={28} height={28} rx={5} />
      <rect className="fx" x={456} y={398} width={60} height={24} rx={12} />
      <circle className="fx" cx={360} cy={294} r={10} />
      <circle className="fx" cx={620} cy={456} r={10} />
      <ellipse className="fx" cx={738} cy={452} rx={10} ry={13} />
      <rect className="fx" x={728} y={464} width={20} height={10} rx={2} />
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
