import type { PageProps } from '@/pages/types';
import {
  LayoutAction,
  LayoutPlaceholder,
} from '@/features/display/ui/index';
import { OutputPublicationSection } from '@/pages/output/sections';
import pageStyles from '@/pages/page-layout.module.css';

export default function OutputPage(_: PageProps) {
  return (
    <div className={pageStyles.outputPage}>
      <header className={pageStyles.outputToolbar}>
        <div>
          <h2>Output · AI 리포트</h2>
          <p>공유와 피드백 결과를 반영한 최종 산출물 검토 화면</p>
        </div>
        <div className={pageStyles.statusItems}>
          <LayoutAction>PDF</LayoutAction>
          <LayoutAction>Preview</LayoutAction>
          <LayoutAction primary>저장 실행</LayoutAction>
        </div>
      </header>

      <main className={pageStyles.reportStage}>
        <OutputPublicationSection
          slots={{
            'output-report-canvas': (
                <LayoutPlaceholder
                  slotId="output-report-canvas"
                  title="Final Report Canvas"
                  description="메타데이터, 검토 항목, Evidence, AI 최종 견해"
                  variant="report"
                  rows={18}
                  icon="file"
                />
            ),
            'publication-settings': (
                <LayoutPlaceholder
                  slotId="publication-settings"
                  title="Publication Settings"
                  description="PDF, Git 저장소, Branch, Notion 배포 설정"
                  variant="form"
                  rows={7}
                  icon="settings"
                />
            ),
          }}
        />
      </main>
    </div>
  );
}
