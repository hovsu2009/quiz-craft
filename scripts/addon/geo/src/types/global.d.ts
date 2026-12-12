/** Ambient declarations for the host Quiz Craft classic-script environment. */
interface Window {
  [key: string]: any;
  QCGeo?: any;
  QCGeoCore?: any;
  __qcGeoBooted?: boolean;
  __qcGeoBuiltinRegistered?: boolean;
  __qcPendingGeo3D?: QCGeo3DConfig | null;
  __qcAutoGeoLive?: boolean;
  __qcLastAutoGeoUrl?: string;
  __qcPrevGeoOps?: any[];
  __qcMount3DViewer?: (element: HTMLElement, config: QCGeo3DConfig) => void;
  toast?: (message: string) => void;
  questions?: any[];
  editingId?: string | number | null;
}
declare var questions: any[] | undefined;
declare var editingId: string | number | null | undefined;
declare var toast: ((message: string) => void) | undefined;
