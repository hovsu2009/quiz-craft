/** Public extension contracts for Quiz Craft Auto Geometry. */
type QCGeoSubject = 'auto' | 'math' | 'physics' | 'chemistry' | 'biology' | 'geography' | 'computer-science' | string;

interface QCGeoMatchData {
  [key: string]: unknown;
}

interface QCGeoTools {
  math?: {
    compileMathExpr(source: string): ((x: number) => number) | null;
    [key: string]: unknown;
  };
  animator?: Record<string, (...args: any[]) => any>;
  media?: Record<string, (...args: any[]) => any>;
  detection?: Record<string, (...args: any[]) => any>;
}

interface QCGeoPlugin {
  id: string;
  subject: QCGeoSubject;
  /** Lower number means higher priority. */
  priority?: number;
  detect(text: string): false | null | undefined | true | QCGeoMatchData;
  render(
    ctx: CanvasRenderingContext2D | null,
    matchData: QCGeoMatchData,
    rawText: string,
    tools: QCGeoTools
  ): void;
}

interface QCGeoPluginMatch {
  plugin: QCGeoPlugin;
  matchData: QCGeoMatchData;
}

interface QCGeo3DConfig {
  type: string;
  title: string;
  labels?: string[];
  rawText?: string;
  [key: string]: unknown;
}
