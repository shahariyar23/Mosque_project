/** Position (%), size (px) and timing (s) of each speck. Fixed, so the server and browser agree. */
const DUST = [
  [8, 22, 2, 7, 0],
  [15, 68, 3, 9, 1.4],
  [23, 41, 2, 8, 3.1],
  [31, 79, 2, 10, 0.7],
  [38, 15, 3, 8, 2.2],
  [44, 57, 2, 9, 4],
  [52, 30, 2, 7, 1.1],
  [59, 72, 3, 10, 2.8],
  [66, 19, 2, 9, 0.4],
  [72, 48, 2, 8, 3.6],
  [79, 83, 3, 9, 1.9],
  [86, 35, 2, 7, 2.5],
  [92, 62, 2, 10, 0.9],
] as const;

/**
 * Drifting gold dust behind the loading screen.
 *
 * Plain CSS. It was a WebGL scene, which made every page of the app download a 3D library just to draw
 * these specks.
 */
export function NoorLoaderScene() {
  return (
    <div aria-hidden="true">
      {DUST.map(([left, top, size, duration, delay]) => (
        <span
          key={left}
          className="noor-loader-dust"
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: size,
            height: size,
            animationDuration: `${duration}s`,
            animationDelay: `-${delay}s`,
          }}
        />
      ))}
    </div>
  );
}
