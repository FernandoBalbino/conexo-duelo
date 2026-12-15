import { Composition } from 'remotion';
import { ConexoVideo } from './Video';
import { FPS, TOTAL } from './timing';

export const RemotionRoot: React.FC = () => (
  <Composition id="ConexoDuelo" component={ConexoVideo} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
);
