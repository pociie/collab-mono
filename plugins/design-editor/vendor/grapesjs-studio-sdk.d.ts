// GrapesJS Studio SDK 타입 stub — 실제 패키지 설치 시 이 파일을 삭제하세요.
// https://docs.grapesjs.com/studio-sdk
declare module '@grapesjs/studio-sdk' {
  export interface GrapesjsEditorOptions {
    container:       HTMLElement;
    project?:        Record<string, unknown>;
    storageManager?: false | Record<string, unknown>;
    plugins?:        unknown[];
    [key: string]:   unknown;
  }

  export interface GrapesjsEditor {
    destroy?(): void;
    getHtml?(): string;
    getCss?(): string;
    getProjectData?(): Record<string, unknown>;
  }

  export function createEditor(options: GrapesjsEditorOptions): GrapesjsEditor;
}
