import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion, useOnScreen } from './motion';

// Technical schematics for each project, drawn on a 400 x 200 canvas.

const arrowHead = (x1, y1, x2, y2, size = 5) => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const left = [x2 - size * Math.cos(angle - 0.45), y2 - size * Math.sin(angle - 0.45)];
  const right = [x2 - size * Math.cos(angle + 0.45), y2 - size * Math.sin(angle + 0.45)];
  return `M${x2} ${y2}L${left[0].toFixed(1)} ${left[1].toFixed(1)}L${right[0].toFixed(1)} ${right[1].toFixed(1)}Z`;
};

function Arrow({ x1, y1, x2, y2, flow = false, both = false }) {
  return (
    <g className={flow ? 'dg-arrow dg-flow' : 'dg-arrow'}>
      <path className="dg-wire" d={`M${x1} ${y1}L${x2} ${y2}`} />
      <path className="dg-head" d={arrowHead(x1, y1, x2, y2)} />
      {both && <path className="dg-head" d={arrowHead(x2, y2, x1, y1)} />}
    </g>
  );
}

function Box({ x, y, w, h, label, sub, variant, labelY, rx = 2 }) {
  const top = labelY ?? (sub ? y + h / 2 - 4 : y + h / 2);
  return (
    <g>
      <rect className={`dg-box${variant ? ` dg-box-${variant}` : ''}`} x={x} y={y} width={w} height={h} rx={rx} />
      {label && <text className="dg-label" x={x + w / 2} y={top} dy="0.35em">{label}</text>}
      {sub && <text className="dg-sub" x={x + w / 2} y={top + 11} dy="0.35em">{sub}</text>}
    </g>
  );
}

function WindowChrome({ x, y, w, h, title }) {
  return (
    <g>
      <rect className="dg-box" x={x} y={y} width={w} height={h} rx="4" />
      <path className="dg-rule" d={`M${x} ${y + 13}H${x + w}`} />
      {[0, 1, 2].map((dot) => <circle key={dot} className="dg-dot" cx={x + 8 + dot * 7} cy={y + 6.5} r="2" />)}
      {title && <text className="dg-sub" x={x + w / 2 + 10} y={y + 6.5} dy="0.35em">{title}</text>}
    </g>
  );
}

// A data packet travelling in a straight line from (x1, y1) to (x2, y2).
function Packet({ x1, y1, x2, y2, dur = 1.6, delay = 0, r = 2.3, variant, frame = false }) {
  const className = `dg-packet${variant ? ` dg-packet-${variant}` : ''}`;
  const style = { '--dx': `${x2 - x1}px`, '--dy': `${y2 - y1}px`, '--dur': `${dur}s`, '--delay': `${delay}s` };
  if (frame) {
    return <rect className={`${className} dg-packet-frame`} x={x1 - 4} y={y1 - 3} width="8" height="6" rx="1" style={style} />;
  }
  return <circle className={className} cx={x1} cy={y1} r={r} style={style} />;
}

// A stream of evenly spaced packets on one wire.
function Stream({ count = 3, dur = 1.6, ...wire }) {
  return Array.from({ length: count }, (_, index) => (
    <Packet key={index} {...wire} dur={dur} delay={-(dur / count) * index} />
  ));
}

// A steady status LED (it does not blink or pulse).
function Led({ cx, cy, r = 2.4, dur = 1, delay = 0, variant = 'ok' }) {
  return <circle className={`dg-blink dg-blink-${variant}`} cx={cx} cy={cy} r={r} style={{ '--dur': `${dur}s`, '--delay': `${delay}s` }} />;
}

function Mak8u() {
  const peripherals = ['DMA', 'SPI', 'I2C', 'UART', 'GPIO', 'PWM', 'XADC'];
  return (
    <>
      <Box x={160} y={8} w={80} h={30} label="MMCM" sub="2:1 RATIO" variant="ink" />
      <path className="dg-wire dg-clock dg-clock-live" d="M180 38V48H76V60M220 38V48H324V60" />
      <text className="dg-note" x="118" y="43">50 MHz</text>
      <text className="dg-note" x="282" y="43">100 MHz</text>

      <Box x={12} y={60} w={128} h={62} label="CORE A, 5-STAGE" labelY={72} />
      {[0, 1, 2, 3, 4].map((stage) => (
        <rect key={stage} className="dg-cell" x={22 + stage * 22.5} y={86} width="18" height="24" />
      ))}
      <rect className="dg-stage-token" x="22" y="86" width="18" height="24" style={{ '--steps': 5, '--dx': '112.5px', '--dur': '2.5s' }} />
      {[0, 1, 2, 3, 4].map((stage) => (
        <text key={stage} className="dg-sub" x={31 + stage * 22.5} y="98" dy="0.35em">{['IF', 'ID', 'EX', 'MEM', 'WB'][stage]}</text>
      ))}

      <Box x={260} y={60} w={128} h={62} label="CORE B, 7-STAGE" labelY={72} />
      {[0, 1, 2, 3, 4, 5, 6].map((stage) => (
        <rect key={stage} className="dg-cell" x={270 + stage * 16} y={86} width="12" height="24" />
      ))}
      <rect className="dg-stage-token" x="270" y="86" width="12" height="24" style={{ '--steps': 7, '--dx': '112px', '--dur': '1.75s' }} />
      {[0, 1, 2, 3, 4, 5, 6].map((stage) => (
        <text key={stage} className="dg-sub" x={276 + stage * 16} y="98" dy="0.35em">{stage + 1}</text>
      ))}

      <Box x={164} y={58} w={72} h={66} variant="accent" label="INTER-CORE" labelY={70} />
      <text className="dg-sub" x="200" y="88" dy="0.35em">QUEUES</text>
      <text className="dg-sub" x="200" y="99" dy="0.35em">SEMAPHORES</text>
      <text className="dg-sub" x="200" y="110" dy="0.35em">BARRIERS</text>
      <Arrow x1={140} y1={91} x2={164} y2={91} both />
      <Arrow x1={236} y1={91} x2={260} y2={91} both />
      <Packet x1={141} y1={88} x2={163} y2={88} dur={1.25} r={1.8} />
      <Packet x1={259} y1={94} x2={237} y2={94} dur={0.875} delay={-0.4} r={1.8} variant="navy" />
      <Packet x1={237} y1={88} x2={259} y2={88} dur={1.25} delay={-0.6} r={1.8} />

      <path className="dg-wire" d="M76 122V146M324 122V146M200 124V128M200 142V146" />
      <Box x={164} y={128} w={72} h={14} label="LOCK ARBITER" variant="paper" />
      <Led cx={230} cy={135} r={1.8} dur={0.875} variant="hot" />
      <path className="dg-bus" d="M44 146H356" />
      <Packet x1={44} y1={146} x2={356} y2={146} dur={3.5} r={2.6} />
      {peripherals.map((name, index) => {
        const x = 21 + index * 52;
        return (
          <g key={name}>
            <path className="dg-wire" d={`M${x + 23} 146V158`} />
            <Box x={x} y={158} w={46} h={22} label={name} />
            <rect className="dg-flash" x={x} y={158} width="46" height="22" rx="2" style={{ '--delay': `${(index * 52 + 2) / 312 * 3.5}s`, '--dur': '3.5s' }} />
          </g>
        );
      })}
    </>
  );
}

function Garuda() {
  return (
    <>
      <rect className="dg-boundary" x="8" y="10" width="318" height="180" rx="6" />
      <text className="dg-sub dg-start" x="18" y="22" dy="0.35em">HOME NETWORK, ON-PREMISES</text>
      <text className="dg-sub" x="167" y="176" dy="0.35em">NO VIDEO LEAVES THE HOME</text>

      <rect className="dg-box" x="22" y="78" width="52" height="34" rx="3" />
      <circle className="dg-lens dg-lens-live" cx="48" cy="95" r="10" />
      <circle className="dg-dot" cx="48" cy="95" r="4" />
      <Led cx={67} cy={84} r={1.8} dur={1.2} variant="hot" />
      <text className="dg-sub" x="48" y="124" dy="0.35em">CAMERA REC</text>
      <Arrow x1={74} y1={95} x2={98} y2={95} />
      <Stream x1={76} y1={95} x2={96} y2={95} count={2} dur={0.9} frame />

      <Box x={98} y={38} w={120} h={116} label="RASPBERRY PI 5" labelY={50} />
      <Box x={110} y={62} w={96} h={36} label="HAILO-8L M.2" sub="13 TOPS NPU" variant="accent" labelY={74} />
      {[0, 1, 2, 3, 4, 5].map((bar) => (
        <rect key={bar} className="dg-eq" x={126 + bar * 11} y="90" width="7" height="5" rx="1" style={{ '--delay': `${-bar * 0.17}s` }} />
      ))}
      <Box x={110} y={106} w={96} h={36} label="YOLOv8s" sub="INT8 QUANTIZED" variant="paper" />
      <path className="dg-wire" d="M158 98V106" />
      <Packet x1={158} y1={98} x2={158} y2={106} dur={0.9} r={1.6} />
      <Arrow x1={218} y1={95} x2={242} y2={95} />
      <Stream x1={220} y1={95} x2={240} y2={95} count={2} dur={0.9} variant="navy" />

      <WindowChrome x={242} y={48} w={72} h={90} />
      <svg x="243" y="62" width="70" height="75" viewBox="243 62 70 75" overflow="hidden">
        <g className="dg-walk">
          <path className="dg-figure" d="M268 132v-14a10 10 0 0 1 20 0v14" />
          <circle className="dg-figure" cx="278" cy="99" r="6" />
          <g className="dg-detect-live">
            <rect className="dg-detect" x="262" y="84" width="32" height="50" />
            <rect className="dg-tag" x="262" y="76" width="40" height="8" />
            <text className="dg-tag-text" x="282" y="80" dy="0.35em">PERSON 0.94</text>
          </g>
        </g>
        <rect className="dg-scanline" x="243" y="62" width="70" height="1.5" />
      </svg>
      <text className="dg-sub" x="278" y="150" dy="0.35em">LOCAL ALERT</text>
      <circle className="dg-led-alert dg-detect-live" cx="305" cy="150" r="2.5" />

      <path className="dg-wire dg-blocked" d="M326 95H342" />
      <Packet x1={326} y1={95} x2={346} y2={95} dur={1.6} r={1.8} variant="blocked" />
      <path className="dg-cloud" d="M348 104H382A10 10 0 0 0 383 84A14 14 0 0 0 357 80A11 11 0 0 0 348 104Z" />
      <path className="dg-cross" d="M352 78L380 108M380 78L352 108" />
      <text className="dg-sub" x="366" y="122" dy="0.35em">CLOUD</text>
    </>
  );
}

function Breadth() {
  const vitals = 'M24 84h10l3-3 3 3h6l3-14 4 24 3-10h8l3-3 3 3h6l3-14 4 24 3-10h6';
  const motion = 'M24 144h14l3-2 3 3 3-2h10l3-26 3 36 3-12h6l3-2 3 2h14';
  return (
    <>
      <rect className="dg-box" x="14" y="28" width="90" height="144" rx="12" />
      <text className="dg-label" x="59" y="42" dy="0.35em">WEARABLE</text>
      <text className="dg-sub dg-start" x="24" y="60" dy="0.35em">VITALS</text>
      <Led cx={92} cy={60} r={1.8} dur={0.8} variant="hot" />
      <path className="dg-trace dg-trace-ghost" d={vitals} />
      <path className="dg-trace dg-draw" pathLength="1" d={vitals} style={{ '--dur': '2.4s' }} />
      <text className="dg-sub dg-start" x="24" y="110" dy="0.35em">MOTION</text>
      <path className="dg-trace dg-trace-ghost" d={motion} />
      <path className="dg-trace dg-trace-alert dg-draw" pathLength="1" d={motion} style={{ '--dur': '4.8s' }} />
      <text className="dg-note dg-start dg-fall" x="64" y="122" dy="0.35em">FALL</text>
      <Arrow x1={104} y1={100} x2={122} y2={100} />
      <Stream x1={105} y1={100} x2={120} y2={100} count={2} dur={0.8} />

      <Box x={122} y={40} w={100} h={40} label="DSP FUSION" sub="MULTI-MODAL" />
      <path className="dg-wire" d="M172 80V100" />
      <Packet x1={172} y1={80} x2={172} y2={100} dur={0.8} r={1.8} />
      <Box x={122} y={100} w={100} h={50} label="RANDOM FOREST" sub="104 FEATURES" variant="accent" labelY={112} />
      {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
        <rect key={bar} className="dg-eq" x={137 + bar * 10} y="136" width="6" height="5" rx="1" style={{ '--delay': `${-bar * 0.13}s` }} />
      ))}
      <text className="dg-sub" x="172" y="162" dy="0.35em">ON-DEVICE</text>
      <Arrow x1={222} y1={112} x2={250} y2={112} />
      <Stream x1={224} y1={112} x2={248} y2={112} count={2} dur={1.2} variant="navy" />
      <text className="dg-note" x="236" y="104">MQTT</text>

      <WindowChrome x={250} y={22} w={140} h={156} title="FLOOR PLAN" />
      <rect className="dg-room" x="260" y="44" width="120" height="96" />
      <path className="dg-room" d="M300 44V74M300 84V100M340 44V60M340 70V100M260 100H290M300 100H350M360 100H380M320 100V140" />
      <Led cx={280} cy={70} r={3.5} dur={3.2} />
      <Led cx={320} cy={84} r={3.5} dur={3.2} delay={-0.8} />
      <Led cx={290} cy={122} r={3.5} dur={3.2} delay={-1.6} />
      <Led cx={352} cy={122} r={3.5} dur={3.2} delay={-2.4} />
      <circle className="dg-led-alert" cx="360" cy="78" r="3.5" />
      <Box x={260} y={148} w={120} h={20} label="LOCAL RAG ASSISTANT" variant="paper" />
      <rect className="dg-caret" x="372" y="154" width="1.4" height="8" />
    </>
  );
}

function Thermal() {
  const heat = [1, 2, 3, 1, 2, 4, 3, 0];
  return (
    <>
      <text className="dg-sub dg-start" x="18" y="22" dy="0.35em">1-WIRE BUS ON ONE GPIO</text>
      <path className="dg-bus" d="M18 36H270" />
      <rect className="dg-stage-token dg-poll" x="23" y="44" width="18" height="34" rx="3" style={{ '--steps': 8, '--dx': '240px', '--dur': '4s' }} />
      {Array.from({ length: 8 }, (_, index) => {
        const cx = 32 + index * 30;
        return (
          <g key={index}>
            <path className="dg-wire" d={`M${cx} 36V48`} />
            <path className="dg-sensor" d={`M${cx - 7} 62V54a7 7 0 0 1 14 0V62Z`} />
            <text className="dg-sub" x={cx} y="72" dy="0.35em">{`T${index + 1}`}</text>
          </g>
        );
      })}
      <Stream x1={22} y1={36} x2={268} y2={36} count={2} dur={4} r={2} />
      <Box x={270} y={16} w={116} h={44} label="ESP32-S3" sub="MODBUS RTU SLAVE" variant="ink" />
      <Led cx={378} cy={23} r={1.8} dur={0.5} variant="hot" />

      <path className="dg-wire dg-flow" d="M322 60V126H262" />
      <path className="dg-wire dg-flow" d="M332 60V136H262" />
      <Packet x1={322} y1={126} x2={264} y2={126} dur={1.4} r={1.8} />
      <Packet x1={332} y1={136} x2={264} y2={136} dur={1.4} delay={-0.7} r={1.8} variant="navy" />
      <text className="dg-label dg-start" x="340" y="96" dy="0.35em">RS-485</text>
      <text className="dg-sub dg-start" x="340" y="108" dy="0.35em">A / B PAIR</text>

      <WindowChrome x={14} y={84} w={248} h={106} title="SCADA DASHBOARD" />
      {heat.map((level, index) => {
        const x = 24 + (index % 4) * 29;
        const y = 106 + Math.floor(index / 4) * 29;
        return (
          <rect
            key={index}
            className={`dg-heat dg-heat-${level} dg-heat-live`}
            x={x}
            y={y}
            width="26"
            height="26"
            rx="1"
            style={{ '--delay': `${(index * 0.5) % 4}s` }}
          />
        );
      })}
      <circle className="dg-hotspot" cx="66" cy="148" r="17" />
      <text className="dg-sub dg-start" x="24" y="176" dy="0.35em">2D HEATMAP, HOTSPOT</text>

      {[0, 1, 2, 3, 4].map((line) => (
        <path
          key={line}
          className="dg-surface dg-surface-live"
          style={{ '--delay': `${-line * 0.3}s` }}
          d={`M${156 + line * 4} ${150 - line * 8}q12 ${-10 - line * 2} 24 -3t24 -2t24 -6`}
        />
      ))}
      <text className="dg-sub dg-start" x="156" y="106" dy="0.35em">3D SURFACE</text>
      <Box x={152} y={160} w={102} h={20} label="ISOLATION FOREST" variant="accent" />
      <Led cx={247} cy={165} r={1.8} dur={2.4} variant="hot" />
    </>
  );
}

function Battery() {
  const levels = [0.78, 0.46, 0.92, 0.6];
  const mean = levels.reduce((sum, level) => sum + level, 0) / levels.length;
  return (
    <>
      {levels.map((level, index) => {
        const x = 38 + index * 88;
        return (
          <g key={index}>
            <rect className="dg-box" x={x + 22} y="18" width="16" height="5" />
            <rect className="dg-box" x={x} y="23" width="60" height="52" rx="3" />
            <rect
              className={`dg-charge dg-charge-live${index === 2 ? ' dg-charge-high' : ''}${index === 1 ? ' dg-charge-low' : ''}`}
              x={x + 4}
              y={27}
              width="52"
              height="44"
              rx="1"
              style={{ '--from': level, '--to': mean }}
            />
            <path className="dg-level" d={`M${x + 4} ${71 - 44 * mean}H${x + 56}`} />
            <text className="dg-sub" x={x + 30} y="86" dy="0.35em">{`CELL ${index + 1}`}</text>
            {index < 3 && <path className="dg-wire" d={`M${x + 60} 49H${x + 88}`} />}
          </g>
        );
      })}

      <Box x={110} y={100} w={180} h={30} label="BIDIRECTIONAL FLYBACK" sub="PROPORTIONAL DUTY CYCLE" variant="paper" />
      <Led cx={282} cy={106} r={1.8} dur={0.16} variant="hot" />
      <path className="dg-wire dg-accent-line" d="M246 75V100" />
      <Stream x1={246} y1={77} x2={246} y2={98} count={2} dur={0.9} />
      <Arrow x1={156} y1={100} x2={156} y2={77} />
      <Stream x1={156} y1={98} x2={156} y2={80} count={2} dur={0.9} variant="green" />
      <path className="dg-wire dg-thin" d="M68 75V115H110M332 75V115H290" />

      <path className="dg-axis" d="M34 146V190H384" />
      {[150, 160, 172, 184].map((start, index) => (
        <path
          key={start}
          className={`dg-curve dg-curve-${index} dg-draw`}
          pathLength="1"
          style={{ '--dur': '4.8s', '--delay': `${index * 0.12}s` }}
          d={`M34 ${start}C110 ${start} 170 168 250 168H384`}
        />
      ))}
      <path className="dg-playhead dg-playhead-wide" d="M34 146V190" style={{ '--dur': '4.8s' }} />
      <text className="dg-note dg-start" x="40" y="143">ΔV ≈ 1.3 V</text>
      <text className="dg-note dg-end" x="382" y="162">≈ 0 V</text>
    </>
  );
}

function SmartFactory() {
  const machines = Array.from({ length: 13 }, (_, index) => {
    const row = index < 7 ? 0 : 1;
    const col = row ? index - 7 : index;
    return { index, x: (row ? 32 : 16) + col * 32, y: row ? 100 : 40 };
  });
  const beat = (index) => `${-((index * 0.37) % 2.6).toFixed(2)}s`;
  return (
    <>
      <text className="dg-sub dg-start" x="16" y="24" dy="0.35em">13 MACHINES ON THE SHOP FLOOR</text>
      {machines.map(({ index, x, y }) => (
        <g key={index}>
          <rect className="dg-box" x={x} y={y} width="24" height="28" rx="2" />
          <path className="dg-rule" d={`M${x + 4} ${y + 18}H${x + 20}`} />
          {index !== 9 && (
            <rect className="dg-cycle" x={x + 4} y={y + 17} width="16" height="2" rx="1" style={{ '--delay': beat(index) }} />
          )}
          {index === 9
            ? <circle className="dg-led-alert" cx={x + 17} cy={y + 7} r="2.6" />
            : <Led cx={x + 17} cy={y + 7} r={2.6} dur={2.6} delay={-((index * 0.37) % 2.6)} />}
          <path className="dg-wire dg-thin" d={`M${x + 12} ${y + 28}V${y + 38}`} />
        </g>
      ))}
      <path className="dg-bus" d="M28 78H248M44 138H248M248 78V138" />
      <Stream x1={28} y1={78} x2={248} y2={78} count={3} dur={3} r={2} />
      <Stream x1={44} y1={138} x2={248} y2={138} count={3} dur={3} r={2} variant="navy" />
      <Arrow x1={248} y1={108} x2={268} y2={108} />
      <Stream x1={249} y1={108} x2={266} y2={108} count={2} dur={0.8} />

      <WindowChrome x={268} y={24} w={122} h={152} title="SUPERVISOR VIEW" />
      {machines.map(({ index }) => (
        <rect
          key={index}
          className={index === 9 ? 'dg-tile dg-tile-alert' : 'dg-tile dg-tile-live'}
          x={280 + (index % 5) * 20}
          y={48 + Math.floor(index / 5) * 17}
          width="16"
          height="12"
          rx="1"
          style={{ '--delay': beat(index) }}
        />
      ))}
      <text className="dg-value" x="329" y="126" dy="0.35em">−89%</text>
      <text className="dg-sub" x="329" y="146" dy="0.35em">MANUAL CHECK TIME</text>
      <text className="dg-sub" x="329" y="160" dy="0.35em">ONE LIVE VIEW</text>
    </>
  );
}

function EvPil() {
  return (
    <>
      <WindowChrome x={10} y={14} w={150} h={172} title="HOST VEHICLE SIM" />
      <text className="dg-sub dg-start" x="20" y="38" dy="0.35em">DRIVE CYCLE US06</text>
      <path className="dg-axis" d="M20 48V78H150" />
      <path className="dg-trace dg-trace-ghost" d="M22 76c8 0 10-18 18-20s8 8 14 6 6-14 14-16 10 20 18 18 6-10 14-10 10 14 18 14 8-6 12-6" />
      <path className="dg-trace dg-draw" pathLength="1" style={{ '--dur': '4.8s' }} d="M22 76c8 0 10-18 18-20s8 8 14 6 6-14 14-16 10 20 18 18 6-10 14-10 10 14 18 14 8-6 12-6" />
      <path className="dg-playhead" d="M22 48V78" style={{ '--dur': '4.8s' }} />
      <Box x={20} y={88} w={130} h={34} label="VEHICLE MODEL" sub="BATTERY AND DRIVETRAIN" />
      <path className="dg-wire" d="M85 122V132" />
      <Box x={20} y={132} w={130} h={24} label="ENERGY (Wh/km)" variant="paper" labelY={141} />
      <rect className="dg-meter-track" x="28" y="149" width="114" height="3" rx="1.5" />
      <rect className="dg-meter" x="28" y="149" width="114" height="3" rx="1.5" style={{ '--dur': '4.8s' }} />
      <text className="dg-sub" x="85" y="170" dy="0.35em">PIL-EVALUATED</text>

      <Arrow x1={160} y1={76} x2={208} y2={76} />
      <Stream x1={162} y1={76} x2={204} y2={76} count={3} dur={1.2} />
      <Arrow x1={208} y1={124} x2={160} y2={124} />
      <Stream x1={206} y1={124} x2={164} y2={124} count={3} dur={1.2} variant="navy" />
      <text className="dg-note" x="184" y="70">SPEED</text>
      <text className="dg-note" x="184" y="138">COMMAND</text>
      <text className="dg-sub" x="184" y="96" dy="0.35em">USB</text>
      <text className="dg-sub" x="184" y="106" dy="0.35em">SERIAL</text>

      <rect className="dg-boundary" x="208" y="14" width="182" height="172" rx="6" />
      <text className="dg-sub dg-start" x="218" y="26" dy="0.35em">ESP32-S3 TARGET</text>
      <Box x={220} y={38} w={158} h={38} label="SUPERVISOR, 10 Hz" sub="RULES vs SAC" variant="accent" />
      <Led cx={370} cy={45} dur={1} />
      <path className="dg-wire" d="M299 76V86" />
      <Packet x1={299} y1={76} x2={299} y2={86} dur={1} r={1.8} />
      <Box x={220} y={86} w={158} h={34} label="SPEED LOOP, 100 Hz" sub="TRACKING CONTROL" variant="ink" />
      <Led cx={370} cy={93} dur={0.2} variant="hot" />
      <path className="dg-wire" d="M259 120V130M339 120V130" />
      <Box x={220} y={130} w={78} h={30} label="KALMAN" sub="2-STATE" variant="paper" />
      <Box x={300} y={130} w={78} h={30} label="FAULT" sub="MONITOR" variant="paper" />
      <Led cx={371} cy={136} dur={2.4} variant="ok" r={2} />
      <text className="dg-sub" x="299" y="174" dy="0.35em">POLICY 0.121 ms, 19.3 KB</text>
    </>
  );
}

const DIAGRAMS = {
  'ev-pil': { caption: 'Processor-in-the-loop setup', spec: '10 / 100 Hz over USB', Diagram: EvPil },
  mak8u: { caption: 'Dual-core block diagram', spec: '50 / 100 MHz at 2:1', Diagram: Mak8u },
  garuda: { caption: 'On-device inference path', spec: 'INT8 on a Hailo-8L', Diagram: Garuda },
  breadth: { caption: 'Sensing-to-alert data path', spec: '104-feature RF', Diagram: Breadth },
  thermal: { caption: 'Sensor bus to SCADA view', spec: '8 × DS18B20 to RS-485', Diagram: Thermal },
  battery: { caption: 'Active charge redistribution', spec: 'ΔV from 1.3 V to near 0', Diagram: Battery },
  'smart-factory': { caption: 'Machine telemetry to supervisor', spec: '13 machines', Diagram: SmartFactory },
};

const SLOW = 0.15;

// Slows every animation in a figure while the pointer is over it, easing between
// speeds so packets brake and pick up again rather than switching rate.
function useSlowMotion() {
  const speed = useRef(1);
  const frame = useRef(0);

  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  return (svg, target) => {
    if (!svg?.getAnimations || prefersReducedMotion()) return;
    const animations = svg.getAnimations({ subtree: true });
    window.cancelAnimationFrame(frame.current);
    const step = () => {
      speed.current += (target - speed.current) * 0.14;
      if (Math.abs(target - speed.current) < 0.01) speed.current = target;
      animations.forEach((animation) => { animation.playbackRate = speed.current; });
      if (speed.current !== target) frame.current = window.requestAnimationFrame(step);
    };
    step();
  };
}

export default function ProjectIllustration({ projectId }) {
  const [ref, onScreen] = useOnScreen();
  const canvasRef = useRef(null);
  const readoutRef = useRef(null);
  const setSpeed = useSlowMotion();
  const entry = DIAGRAMS[projectId];
  if (!entry) return null;
  const { caption, spec, Diagram } = entry;

  // A probe over the drawing, reading out the canvas coordinates it points at.
  const onProbe = (event) => {
    if (event.pointerType === 'touch') return;
    const canvas = canvasRef.current;
    const box = canvas.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
    canvas.style.setProperty('--probe-x', `${x * box.width}px`);
    canvas.style.setProperty('--probe-y', `${y * box.height}px`);
    canvas.classList.toggle('probe-flip', x > 0.7);
    readoutRef.current.textContent = `${Math.round(x * 400)}, ${Math.round(y * 200)}`;
    if (!canvas.classList.contains('is-probed')) {
      canvas.classList.add('is-probed');
      setSpeed(canvas.querySelector('svg'), SLOW);
    }
  };
  const onProbeEnd = () => {
    const canvas = canvasRef.current;
    if (!canvas.classList.contains('is-probed')) return;
    canvas.classList.remove('is-probed');
    setSpeed(canvas.querySelector('svg'), 1);
  };

  return (
    <figure ref={ref} className={`project-illustration visual-${projectId}${onScreen ? ' is-live' : ''}`} aria-hidden="true">
      <div ref={canvasRef} className="figure-canvas" onPointerMove={onProbe} onPointerLeave={onProbeEnd}>
        <svg viewBox="0 0 400 200" focusable="false" preserveAspectRatio="xMidYMid meet">
          <Diagram />
        </svg>
        <span className="probe probe-v" />
        <span className="probe probe-h" />
        <span ref={readoutRef} className="probe-readout" />
      </div>
      <figcaption>
        <span>{caption}</span>
        <span>{spec}</span>
      </figcaption>
    </figure>
  );
}
