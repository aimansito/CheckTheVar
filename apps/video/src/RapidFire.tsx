import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE, colors, fonts } from "./brand";
import { Background } from "./components/Background";
import { Logo } from "./components/Logo";
import { RF, askOf, rapidTimeline, type RapidItem, type RapidQuestion } from "./rapidTypes";

/**
 * Ronda rápida: gancho → 5 preguntas cada vez más rápidas → "¿Cuántas has acertado?".
 * Estímulos: golpe de entrada del texto, barra de tiempo que se vacía, tic al final,
 * destello + temblor + línea de fuera de juego en cada respuesta, y barrido entre preguntas.
 */
export const RapidFire: React.FC<{ item: RapidItem }> = ({ item }) => {
  const frame = useCurrentFrame();
  const { starts, outroStart } = rapidTimeline(item);

  // Temblor de cámara al revelar cada respuesta (4 frames).
  let shake = 0;
  starts.forEach((s, i) => {
    const r = frame - (s + askOf(i));
    if (r >= 0 && r < 5) shake = (r % 2 === 0 ? 1 : -1) * (10 - r * 2);
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg, fontFamily: fonts.body, color: colors.text }}>
      <Background />
      <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
        {frame < RF.hook + 4 && <Hook item={item} />}
        {item.questions.map((q, i) => (
          <Sequence key={i} from={starts[i]!} durationInFrames={askOf(i) + RF.reveal} layout="none">
            <QuestionScene q={q} index={i} total={item.questions.length} theme={item.theme} ask={askOf(i)} />
          </Sequence>
        ))}
        <Sequence from={outroStart} layout="none">
          <Outro total={item.questions.length} />
        </Sequence>
      </AbsoluteFill>
      <Sounds item={item} />
    </AbsoluteFill>
  );
};

/* ───────── Gancho (visible desde el fotograma 0) ───────── */

const Hook: React.FC<{ item: RapidItem }> = ({ item }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Todo se lee desde el fotograma 0 (es lo primero que se ve y la portada); el golpe es leve.
  const pop = spring({ frame, fps, config: { damping: 9, stiffness: 220 }, from: 1.08, to: 1 });
  const line2 = 1;
  const out = interpolate(frame, [RF.hook - 6, RF.hook + 2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pulse = 1 + Math.sin(frame / 3) * 0.015;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out, padding: `0 ${SAFE.right}px 0 ${SAFE.left}px` }}>
      <div style={{ textAlign: "center", transform: `scale(${pop * pulse})` }}>
        <div
          style={{
            display: "inline-block",
            background: colors.varGreen,
            color: colors.bg,
            fontFamily: fonts.display,
            fontSize: 52,
            padding: "6px 26px",
            borderRadius: 14,
            textTransform: "uppercase",
            letterSpacing: 2,
          }}
        >
          {item.theme}
        </div>
        <div style={{ fontFamily: fonts.display, fontSize: 300, lineHeight: 0.9, marginTop: 30, color: colors.varGreen, textShadow: "0 0 50px rgba(57,226,122,0.45)" }}>
          {item.questions.length}
        </div>
        <div style={{ fontFamily: fonts.display, fontSize: 150, lineHeight: 0.95, textTransform: "uppercase" }}>preguntas</div>
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: 92,
            lineHeight: 1,
            marginTop: 14,
            color: colors.text,
            textTransform: "uppercase",
            transform: `translateY(${(1 - line2) * 60}px)`,
            opacity: line2,
            textShadow: "0 0 40px rgba(57,226,122,0.5)",
          }}
        >
          Cada vez más rápido
        </div>
        <div style={{ marginTop: 34, fontSize: 50, fontWeight: 800, opacity: line2 }}>¿Cuántas aciertas?</div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── Pregunta ───────── */

const LETTERS = ["A", "B", "C"];

const QuestionScene: React.FC<{ q: RapidQuestion; index: number; total: number; theme: string; ask: number }> = ({ q, index, total, theme, ask }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const revealed = frame >= ask;
  const r = frame - ask; // frames desde la respuesta

  const slam = spring({ frame, fps, config: { damping: 10, stiffness: 260 }, from: 1.28, to: 1 });
  const enter = interpolate(frame, [0, 4], [0, 1], { extrapolateRight: "clamp" });
  const leave = interpolate(frame, [ask + RF.reveal - 4, ask + RF.reveal], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const timeLeft = interpolate(frame, [4, ask], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const barColor = timeLeft > 0.5 ? colors.varGreen : timeLeft > 0.25 ? "#F5C542" : colors.goalKo;
  const last = index === total - 1;

  return (
    <AbsoluteFill style={{ opacity: enter, transform: `translateX(${-leave * 1080}px)` }}>
      {/* Cabecera: logo y progreso */}
      <div style={{ position: "absolute", top: SAFE.top + 10, left: SAFE.left, right: SAFE.right, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ height: 80, display: "flex", alignItems: "center" }}>
          <div style={{ transform: "scale(0.5)", transformOrigin: "left center" }}>
            <Logo />
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {Array.from({ length: total }).map((_, k) => (
            <div
              key={k}
              style={{
                width: 34,
                height: 12,
                borderRadius: 6,
                background: k < index || (k === index && revealed) ? colors.varGreen : k === index ? colors.text : colors.line,
                transform: k === index && !revealed ? `scaleY(${1 + Math.abs(Math.sin(frame / 4)) * 0.4})` : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* Contador de pregunta */}
      <div style={{ position: "absolute", top: 380, left: SAFE.left, right: SAFE.right, textAlign: "center" }}>
        <span style={{ fontFamily: fonts.display, fontSize: 46, color: last ? colors.goalKo : colors.varGreen, letterSpacing: 3, textTransform: "uppercase" }}>
          {last ? "¡La última!" : `Pregunta ${index + 1}/${total}`} · {theme}
        </span>
      </div>

      {/* Enunciado: entra con golpe */}
      <div
        style={{
          position: "absolute",
          top: 460,
          left: SAFE.left,
          right: SAFE.right,
          textAlign: "center",
          fontSize: 80,
          fontWeight: 800,
          lineHeight: 1.12,
          transform: `scale(${slam})`,
          textShadow: "0 6px 30px rgba(0,0,0,0.6)",
        }}
      >
        {q.prompt}
      </div>

      {/* Opciones: entran escalonadas desde la derecha */}
      <div style={{ position: "absolute", top: 830, left: SAFE.left, right: SAFE.right, display: "flex", flexDirection: "column", gap: 26 }}>
        {q.options.map((o, k) => {
          const inK = spring({ frame: frame - 3 - k * 3, fps, config: { damping: 14, stiffness: 240 } });
          const right = k === q.correct_index;
          const pop = revealed && right ? 1 + 0.07 * Math.max(0, 1 - r / 8) : 1;
          const bg = revealed ? (right ? colors.varGreen : colors.goalKoBg) : colors.surface;
          const border = revealed ? (right ? colors.varGreen : colors.goalKo) : colors.line;
          return (
            <div
              key={o}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "26px 30px",
                borderRadius: 26,
                background: bg,
                border: `4px solid ${border}`,
                color: revealed && right ? colors.bg : colors.text,
                opacity: revealed && !right ? 0.45 : 1,
                transform: `translateX(${(1 - inK) * 700}px) scale(${pop})`,
                boxShadow: revealed && right ? "0 0 60px rgba(57,226,122,0.55)" : "none",
              }}
            >
              <span
                style={{
                  width: 74,
                  height: 74,
                  flexShrink: 0,
                  borderRadius: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: fonts.display,
                  fontSize: 46,
                  background: revealed && right ? colors.bg : colors.bezel,
                  color: colors.varGreen,
                }}
              >
                {revealed && right ? (
                  <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  LETTERS[k]
                )}
              </span>
              <span style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.05 }}>{o}</span>
            </div>
          );
        })}
      </div>

      {/* Barra de tiempo que se vacía (y segundos) */}
      {!revealed && (
        <div style={{ position: "absolute", top: 1440, left: SAFE.left, right: SAFE.right }}>
          <div style={{ height: 26, borderRadius: 13, background: colors.bezel, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${timeLeft * 100}%`, background: barColor, borderRadius: 13, boxShadow: `0 0 24px ${barColor}` }} />
          </div>
        </div>
      )}

      {/* Respuesta: sello GOL + línea de fuera de juego + destello */}
      {revealed && (
        <>
          <OffsideSweep r={r} />
          <div
            style={{
              position: "absolute",
              top: 1400,
              left: 0,
              right: 0,
              textAlign: "center",
              fontFamily: fonts.display,
              fontSize: 96,
              color: colors.varGreen,
              textTransform: "uppercase",
              transform: `scale(${spring({ frame: r, fps, config: { damping: 8, stiffness: 300 }, from: 1.6, to: 1 })}) rotate(-4deg)`,
              textShadow: "0 0 50px rgba(57,226,122,0.6)",
            }}
          >
            Gol confirmado
          </div>
          <AbsoluteFill style={{ background: "#fff", opacity: interpolate(r, [0, 3], [0.55, 0], { extrapolateRight: "clamp" }), pointerEvents: "none" }} />
        </>
      )}
    </AbsoluteFill>
  );
};

/** Línea de fuera de juego que cruza la pantalla en diagonal al revelar. */
const OffsideSweep: React.FC<{ r: number }> = ({ r }) => {
  const x = interpolate(r, [0, 10], [-300, 1380], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = interpolate(r, [0, 2, 10, 14], [0, 1, 1, 0], { extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        top: -200,
        left: x,
        width: 10,
        height: 2400,
        background: colors.varGreen,
        opacity: o,
        transform: "rotate(14deg)",
        boxShadow: "0 0 40px 10px rgba(57,226,122,0.6)",
      }}
    />
  );
};

/* ───────── Cierre ───────── */

const Outro: React.FC<{ total: number }> = ({ total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 10, stiffness: 220 }, from: 1.3, to: 1 });
  const lit = Math.floor(interpolate(frame, [8, 30], [0, total + 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: `0 ${SAFE.right}px 0 ${SAFE.left}px`, textAlign: "center" }}>
      <div style={{ transform: `scale(${pop})` }}>
        <div style={{ fontFamily: fonts.display, fontSize: 150, lineHeight: 0.95, textTransform: "uppercase" }}>
          ¿Cuántas
          <br />
          <span style={{ color: colors.varGreen, textShadow: "0 0 40px rgba(57,226,122,0.5)" }}>has acertado?</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 50 }}>
          {Array.from({ length: total + 1 }).map((_, n) => (
            <div
              key={n}
              style={{
                width: 108,
                height: 108,
                borderRadius: 24,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: fonts.display,
                fontSize: 64,
                background: n < lit ? (n === total ? colors.varGreen : colors.surface) : colors.bezel,
                color: n < lit && n === total ? colors.bg : colors.text,
                border: `4px solid ${n < lit ? colors.varGreen : colors.line}`,
                opacity: n < lit ? 1 : 0.35,
              }}
            >
              {n}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 44, fontSize: 52, fontWeight: 800 }}>Dilo en comentarios</div>
        <div style={{ marginTop: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: interpolate(frame, [20, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Logo />
          <div style={{ fontSize: 46, fontWeight: 700, color: colors.textMuted }}>Juega gratis en checkthevar.app</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── Sonido ───────── */

const Sounds: React.FC<{ item: RapidItem }> = ({ item }) => {
  const { starts, outroStart } = rapidTimeline(item);
  return (
    <>
      <Sequence from={0} durationInFrames={20}>
        <Audio src={staticFile("sfx/hit.wav")} volume={0.9} />
      </Sequence>
      <Sequence from={6} durationInFrames={40}>
        <Audio src={staticFile("sfx/whistle.wav")} volume={0.5} />
      </Sequence>
      {starts.map((s, i) => {
        const ask = askOf(i);
        return (
          <Sequence key={i} from={s} layout="none">
            <Sequence from={0} durationInFrames={14}>
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.6} />
            </Sequence>
            {/* Tic en el último segundo */}
            {[ask - 30, ask - 20, ask - 10].map((f) => (
              <Sequence key={f} from={f} durationInFrames={8}>
                <Audio src={staticFile("sfx/tick.wav")} volume={0.75} />
              </Sequence>
            ))}
            <Sequence from={ask} durationInFrames={24}>
              <Audio src={staticFile("sfx/confirm.wav")} volume={0.55} />
            </Sequence>
            <Sequence from={ask} durationInFrames={12}>
              <Audio src={staticFile("sfx/hit.wav")} volume={0.35} />
            </Sequence>
          </Sequence>
        );
      })}
      <Sequence from={outroStart} durationInFrames={30}>
        <Audio src={staticFile("sfx/hit.wav")} volume={0.8} />
      </Sequence>
    </>
  );
};
