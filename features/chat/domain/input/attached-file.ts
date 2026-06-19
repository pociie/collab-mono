// 협력 5: 입력 구성 — 첨부 파일 메타데이터

export type AttachedFile = {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  // 업로드 완료 후 서버 참조 URL 또는 브라우저 ObjectURL
  readonly ref: string;
  readonly uploadedAt: Date;
};
