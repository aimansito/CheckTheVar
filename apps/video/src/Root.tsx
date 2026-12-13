import { Composition } from "remotion";
import { ClipShort } from "./ClipShort";
import { QuizShort } from "./QuizShort";
import { RapidFire } from "./RapidFire";
import { assertRapidItem, rapidTimeline } from "./rapidTypes";
import { VIDEO } from "./brand";
import { assertClipItem, timeline, type ClipItem } from "./clipTypes";
import { assertQuizItem, type QuizItem } from "./types";
import clips from "../data/clips.json";
import lote from "../data/lote.json";
import minijuegos from "../data/minijuegos.json";
import minijuegos2 from "../data/minijuegos-2.json";
import minijuegos3 from "../data/minijuegos-3.json";
import rondaRapida from "../data/ronda-rapida.json";

const items: QuizItem[] = (lote as unknown[]).map(assertQuizItem);
const clipItems: ClipItem[] = [...(clips as unknown[]), ...(minijuegos as unknown[]), ...(minijuegos2 as unknown[]), ...(minijuegos3 as unknown[])].map(assertClipItem);

const rapidItems = (rondaRapida as unknown[]).map(assertRapidItem);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Ronda rápida: 5 preguntas cada vez más rápidas. La duración depende del nº de preguntas. */}
      <Composition
        id="RapidFire"
        component={RapidFire}
        width={VIDEO.width}
        height={VIDEO.height}
        fps={VIDEO.fps}
        durationInFrames={rapidTimeline(rapidItems[0]!).total}
        defaultProps={{ item: rapidItems[0]! }}
        calculateMetadata={({ props }) => ({ durationInFrames: rapidTimeline(props.item).total })}
      />
      {/* Composición genérica: el script de render le pasa cada pregunta como props. */}
      <Composition
        id="QuizShort"
        component={QuizShort}
        {...VIDEO}
        defaultProps={{ item: items[0] }}
      />
      {/* Una composición por pregunta del lote, para previsualizar en el Studio. */}
      {items.map((item) => (
        <Composition
          key={item.slug}
          id={`Quiz-${item.slug}`}
          component={QuizShort}
          {...VIDEO}
          defaultProps={{ item }}
        />
      ))}

      {/* Vídeos con clip real: la duración depende de los tramos de cada vídeo. */}
      <Composition
        id="ClipShort"
        component={ClipShort}
        {...VIDEO}
        defaultProps={{ item: clipItems[0] }}
        calculateMetadata={({ props }) => ({ durationInFrames: timeline(props.item).total })}
      />
      {clipItems.map((item) => (
        <Composition
          key={item.slug}
          id={`Clip-${item.slug}`}
          component={ClipShort}
          {...VIDEO}
          durationInFrames={timeline(item).total}
          defaultProps={{ item }}
        />
      ))}
    </>
  );
};
