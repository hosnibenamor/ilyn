export const Play = () => <svg className="ic play-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>;
export const Pause = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>;
export const Plus = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z" /></svg>;
export const Check = () => <svg className="ic pop" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16l-4-4-1.5 1.5L9 19 21 7l-1.5-1.5z" /></svg>;
export const Info = () => <svg className="ic info-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 10h2v8h-2zm0-4h2v2h-2zM12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z" /></svg>;
export const Back = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7-1.4-1.4L13.2 12 7.6 6.4z" /></svg>;
/** Small equalizer: "something is playing". */
export const Eq = () => <span className="eq" aria-hidden="true"><span /><span /><span /><span /></span>;

/** Cinema arch with marquee bulbs that chase around it. */
const BULBS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI - (i / 8) * Math.PI;
  return [16 + Math.cos(a) * 14.5, 15 - Math.sin(a) * 14.5];
});
export const Logo = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 30V15a12 12 0 0 1 24 0v15z" fill="#ff5b3a" />
    <path className="tri" d="M13 11l8 5-8 5z" fill="#170a0e" />
    {BULBS.map(([x, y], i) => <circle key={i} className="bulb" cx={x} cy={y} r="1.3" fill="#ffd27f" style={{ animationDelay: `${i * 0.18}s` }} />)}
  </svg>
);
