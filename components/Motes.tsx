/** Warm dust drifting up through the hero, like light in a cinema beam. Deterministic so server and client agree. */
const M = Array.from({ length: 22 }, (_, i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453, f = s - Math.floor(s);
  return { left: `${(i * 37 + f * 20) % 100}%`, dur: `${9 + f * 9}s`, delay: `-${(i * 1.7) % 14}s`, size: 2 + Math.round(f * 3) };
});
export default function Motes() {
  return (
    <div className="motes" aria-hidden="true">
      {M.map((m, i) => <i key={i} style={{ left: m.left, animationDuration: m.dur, animationDelay: m.delay, width: m.size, height: m.size }} />)}
    </div>
  );
}
