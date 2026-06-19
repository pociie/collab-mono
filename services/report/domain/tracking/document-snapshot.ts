// Document → Mission → Report 추적을 위한 불변 스냅샷
// 미션 배포 시점에 원문 문서 상태를 캡처하여 이력 추적의 근거로 사용한다

export interface DocumentBlockSnapshot {
  id:        string;
  type:      string;
  text:      string;
  candidate?: boolean;
}

export interface DocumentSnapshot {
  reportId:      string;
  missionId:     string;
  documentId:    string;
  documentTitle: string;
  source:        string;   // 'obsidian' | 'notion' | ...
  capturedAt:    string;   // ISO-8601
  blocks:        DocumentBlockSnapshot[];
  candidateAnchorIds: string[];
}
