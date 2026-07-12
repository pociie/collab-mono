openCrabs 연결

1. Claude CLI 연결
    - 현재 설치된 Claude CLI의 경로와 환경 변수 설정 작업
    - CLaude CLI의 plugin 등록
        참고 자료 : https://www.youtube.com/watch?v=L94yAQR9VvA

        session-report : output 폴더 지정 > html 결과 확인
        claude-md-management :
            tools
                - revise-claude-md : md 변경 사항
                - claude-md-improver : md 사용에 대한 분석
        serena : 코드 탐색 ..
            - 플러그인과 mcp가 설치되어 있어야 함. 패키지 의존성으로 uv
            - dashboard: 127.0.01:24282/dashboard/index.html
        hookify : 실패 조건 ..


엔지니어링 관련

프롬프트 :
    agent skills: https://github.com/addyosmani/agent-skills/tree/main

디자인 :
    open-design skills : 1https://github.com/nexu-io/open-design/tree/main/skills

opencrab 작업 범주 별 컨텍스트 엔지니어링 시 이용할 도구의 프로젝트 구조 작성


컨텍스트 엔지니어링이 관리되는 방법이 들어갔으면 함.
    관리될 수 있는 지표 확인해보기 ..


    Mission Pool 에서는 생성된 미션에 대해 세부 조정이 이루어질 수 있었으면 좋겠어. 따라서 해당 컴포넌트에 조금 더 다양한 작업이
    이뤄질 수 있도록


컴포넌트 단위로 각각의 기능 세분화 ..


스크린샷을 잘 분석했어요. 3가지 디자인 시안을 만들어드릴게요 — 각각 다른 레이아웃 철학으로 Sub-agent 패널을 재해석했습니다.
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 0.25s;
    animation-timing-function: cubic-bezier(0.19, 1, 0.22, 1);
  }
VvisualizeVvisualize show_widget
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 0.25s;
    animation-timing-function: cubic-bezier(0.19, 1, 0.22, 1);
  }
VvisualizeVvisualize show_widget
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 0.25s;
    animation-timing-function: cubic-bezier(0.19, 1, 0.22, 1);
  }
VvisualizeVvisualize show_widget세 가지 시안의 핵심 차이를 정리하면:
시안 A — Split-pane Command Center
왼쪽에 에이전트 목록, 오른쪽에 선택된 에이전트의 상세 작업과 출력물을 보여주는 구조. 에이전트가 많아질수록 관리하기 좋고, 현재 원본 UI와 구조적으로 가장 유사한 방향입니다.
시안 B — Agent Cards with Inline Decision
각 에이전트를 독립 카드로 분리하고, 조정이 필요한 에이전트에는 카드 내부에서 바로 선택·입력할 수 있도록 한 구조. 에이전트별 상태와 진행률을 한눈에 파악하기 좋습니다.
시안 C — Conversational Agent Stream
에이전트들의 메시지를 채팅 스트림처럼 시간 순으로 보여주는 구조. 에이전트가 조정을 요청하면 메시지 아래 선택지와 퀵액션 버튼이 붙어 나옵니다. 문서/코드/디자인 등 작업 유형을 아이콘으로 구분합니다.
어느 방향이 맞는지, 또는 세 가지를 조합하고 싶은 부분이 있으면 말씀해 주세요.




dashboard
    계획 문서 분류 ..
    데이터 구조 생각해보기.
    계획에서 미션으로 > 어떤 정보를 넘겨서 작업이 진행될 수 있도록


    스크롤, 분류 .. >


고민해보아야 할 내용:
    팀에서 팀으로 :
        팀에서 탐의 결과물 합산 ?
        내가 속해있는 팀이 여러개 일 때,
        각 팀에서 사용하는 유비쿼터스를 다루는 내용들..
    머지 시 충돌 문제 :
        코드를 저장했던 미션을 추적. 작성된 리포트 분석 이후 해당 코드의 의도를 파악하고 목표에 맞춰 영향과 대안 제시.
    공유 & 피드백 작업 이후 생성되는 산출물 보고서에 대한 통합 작업 :
        다음 작업을 위해 결정 된 내용과 피드백 사항 등을 분석. 미션에 반영 ..
        통합 미션 생성 >








공유 피드백 - 팀원 초대 & 권한, 검토 상태 없애기.
    미션 뷰어 > 코멘트, 사용자 공유와 피드백 작업을 모아 결정하는 미션을 생성할 수 있도록 작업.


Output
    미션에 대한 결과 보고 ? 추후 작업 처리 ..
    산출물에 대한 후처리 >
        AI 작업 보고서 요약..
        산출물에 후처리 추가할 내용들
            디자인 시안의 경우 before -> after
            코드는 diff
        저장 방식 선택.

        디자인 시안 수정 : https://app.grapesjs.com/docs-sdk/overview/getting-started



에이전트 모니터
    하네스 엔지니어링 모니터링,
    엔지니어링 지표 ? 시각화 . .. . . . . . . . . . . . . . . .
    그래프 시각화 도구 > 미션 연결 상태 확인해보고 .. 현재 컨텍스트 엔지니어링이 어떤 영역에 집중해서 이뤄지고 있는지..
    종료된 미션에 많이 의존하는 엔지니어링 설정의 경우 개선 혹은 삭제

    그래프 정점 분할 이후 미션 정점 내부에 목표 정점 생성..
        ( 목표가 마무리 되었다면 엔지니어링 지표에 참고할 데이터 갱신 )
    sigmajs : https://v4.sigmajs.org/

    각 에이전트 지표
        작업 범주 별
            컨텍스트 사용량 / 토큰 평균 사용량
            어떤 범주의 작업들이 할당되는지
            작업 범주의 스킬 사용량
            의견 조정 횟수
            평균 spawn 시간
            artifact 참고 비율

            확인해보아야 할 지표? : 처리 미션   회귀 감지율    평균 검증 루프    재사용 harness


    각 미션에서 발생했던 .. 지표 ?
        artifact가 참고해서 사용되는 미션 분포




마감일, 팀 이름, 작업 상태 (논의, 배포 완료, 진행 중, 중단, 종료)



Engineering preset ..
    팀 :
        팀의 에이전트 역할 설정 및 작업 범위
        팀 내 공유되는 유비쿼터스 언어 파일 및 도메인 지식

    개인:
        개인 에이전트 역할 설정 및 작업 범위
        개인이 처리할 수 있는 작업 내용 ex. plan, design, front, back 등등 을 설정할 수 있는 내용
            이에 따라 : 평소 자신이 커뮤니케이션하며 요청하는 내용들과 받아야 하는 결과물을 표현하는 설정들

            각 에이전트에 등록할 수 있는 mcp  / skill과 같은 에이전트 설정




컨텍스트 최적화
    코드 격리 실행. 중복 코드 모듈화, 파일시스템을 이용하는 방식으로.. 컨텍스트 확보
    리포트 : 컨텍스트 사용량, 토큰 소모량. 스킬 사용과 관련해서..
    작업 완료까지 : 의견 조정 횟수 ( 에이전트 별 )
    아티팩트 접근 명령어 -> 에이전트 간 핸드오프 , 초기 컨텍스트 로드


엔지니어링
    컨텍스트 엔지니어링 : shared_asset -> artifacts 변경하기



디자인
    전체적인 디자인 시스템.
    요구사항에 맞춰 간단한 데모 사이트 개발
    각 컴포넌트가 제공해야 할 기능 및 디자인 시안
    레이아웃 내 컴포넌트 배치

    시나리오 대로 기능 동작 여부 및 구현 - 보정 작업

    공유 컴포넌트 파악 및 각 컴포넌트 구성 요소 점검 및 분류
    컴포넌트 작성
    레이아웃 배치 및 스타일 적용


이미지나 코드를 해석해서 디자인 형태로 변환.. 문서 편집의 형태로 작업이 가능하도록 ..

고민해보아야 할 부분
    output. : 리뷰, 피드백
    엔지니어링 설정 :




저장소 설정. ..



읽어보기 : https://developers.openai.com/cookbook/examples/agents_sdk/context_personalization

agent flow 사용 사례 읽어보기 ..
도메인 지식 / 팀 내 언어를 어떻게 관리할 수 있는지 ..


미션 모달 2개 수정하기..

    처음 미션이 작성될 때:
        스텝 별 목표를 설정할 수 있어야 함. 작업 범주 지정
        스텝 별 목표에 첨부파일(이미지, 링크, 코드 등이 첨부 될 수 있어야 함.)
        목표 달성을 위한 상세한 설명들 : 이에 대한 상세한 설명들
        작업자
        공동 참여자 추가






계층형 데이터 구조: 강제적인 제약이므로 이러한 요소를 그래프 정점으로 표현할 때에, 이런 계층적 특징이 반영될 수 있도록 자료구조에 포함.
ACIVE DOCS
    - Mission
        - Goal


내 작업 시
    Mission 별 작업을 시작할 때에 미션에 포함된 Goal에 맞춰 Agent의 workflow가 결정
    Agent workflow는 조건에 맞춰 작업을 진행하고 Goal에 대한 의견 조정 요청이나 작업 완료, 거부 등의 형태로 작업을 진해

    1. Agent의 의견 조정 내용이 Goal로부터 추적될 수 있어야 함.
    2. Agent가 제공하는 의견 조정 프롬프트 템플릿에 대한 선언적 정보가 작성되어야 함.


    미션 공유
        작업 도중 미비된 의견 조정을 사용자와 공유할 때, 다른 사용자가 이를 확인해 적절한 피드백 작업을 진행할 수 있어야 함.

    결과물
        의견 조정 내용을 바탕으로 결과물
            이 때에 작업 범주에 따라 before - after 기능, 혹은 diff, AI 코멘트 등을 제공
                Goal 작업 결정 내용에 따라 컨텍스트 내용을 추적할 수 있어야 함.
                이전 작업물의 상태를 추적할 수 있는지?





신규 개발 항목
    로그인 및 팀 선택 창..
    Collaborate를 어떻게 어디에서 활용할지?
    작업 이력 탭


대시보드 회의 준비 버튼을 두는 것이 좋아보임.

prompt는 대화 내용을 저장할 수 있어야 함. memory. ..
    작업 이력 UI 디자인 작업
    협업 환경 디자인 작업

    보고서 분석 AST 문법 확인해보기
    팀 간 번역 AST ..

    협업 그래프 작업 ..



agent workflow
Docs, Mission, Goal, Workflow 에서 문서를 바탕으로 계산되어야 하는 데이터와 이에 대한 범주 >
    전체 문서를 총괄한 엔지니어링 지표 ..
    시각화.. l


LLM wiki 구현하기
    실제 개발 프로세스의. 도메인, 프로그래밍 및 개발 관련 업데이트 이후 적용..



디자인 보완 작업
    1. 회의실 목록 -> 회의실 카드
        회의 시작 시간도 다른 방식으로 표현되었으면 좋겠음.
        회의 주제 항목이 포함되어야 함.
        팀, 문서 개수 삭제
    2. 회의실 생성 ->
        참석 팀 제거
        출처 문서 삭제
    3. 디자인 테마 제공
    4. 저장소 설정들..






## chat


Collaborate
    - 실시간 토론 채팅 창 (실시간)
    - AI 비서
내 작업
    - Orchestrator
    - sub-agent
작업 공유 & 피드백
    - 코멘트


기능적 요구사항
    1. 일반 실시간 채팅
    2. 적절한 코멘트를 달 수 있는 채팅
    3. AI에게 단일 작업을 지시할 수 있는 채팅
    4. AI에게 병렬 작업을 요구할 수 있는 채팅


## agent

workflow 협력 (선언), 에이전트 설정 동기화, workflow 조정,


목적 . 에이전트에 맞는 스킬과 MCP, 엔지니어링 최적화
    검토
    후처리 작업
    에이전트 지표 파악하기, 상황에 맞는 모델 사용


워크 플로 정의
    계획 -> 검토(현재 프로젝트 상황에 맞는 계획인지) -> 조정
        -> 분배 ->

        작업 에이전트(사용자 설정)


이런 정보들을 어디에 저장할지?

chat 모듈에는 프롬프트 기능도 추가해서 제공할 수 있도록 반영.
chat , agent, goal,
report, tracker 켑슐화 후 모듈 서비스로 ..

저장소 선택, AI 등록과 관련한 부분들

저장소 - 문서 저장소(document, mission, report, tacker)
실시간 저장소 - chat, goal
LLM wiki ?

빌드, 설정, 의존성 관리

@resources/plan/strange-sync-document.md

현재 완료된 부분은 문서에 완료된 내용을 반영하고 다음 작업을 시작해주었으면 해.

모호한 부분이 있다면 작업을 중단하고 나와 상의해서 계획에 반영한 뒤 다시 작업을 시작해주었으면 해.

 작업을 진행해줘.



이번주에는 무의미한 작업들, 이상한 작업 조정 쳐내기 ..

    1. 서비스 컴포넌트 실행
    2. 빌드 프로세스 고민해보기
    3. 전날에 어떤 작업이 진행중인지, 혹은 어떤 작업을 마무리했는지

    4. 서비스 컴포넌트 실행 이후 -> 앱 구조 분해 및 구조 재작성..
    5. 컴포넌트 및 스타일 주입이 가능하도록 설정하기 ..


RSC 프로토콜, Turborepo 빌드 파이프라인 관리, NestJS
    컨텍 메일 제출..


서비스 컴포넌트 저장소
team 모듈 작성
RSC 연동
피트니스

빌드 파이프라인, 모듈화
각 서비스 컴포넌트 스키마
아키텍처: 코드 관리 도구
린트, 포매터 설정
토큰 값 샌드박싱 - python


마감 임박
카테고리, 출처, 마감 별로 보여질 수 있도록 ..


저장소 스키마 일치 >
리패치 정책



RSC 스키마 및 스타일 스키마 관리
페이지 내 프로젝트 구조


노션
    API Key: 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

Obsidian
    API URL: https://127.0.0.1:27124/
    API Key: Bearer ece56a21580500ab4f0413196857a7d7a48305862e02baa092cde2ccdfad2a8b


저장소 프레임워크화 구조 작성
레이아웃 구조 점검
오류 및 데이터 없을 때 렌더링 일관화


notion 오류 수정




https://weather.naver.com/ 페이지를 확인해서 수도권 지역의 최근 7일간 날씨 정보를 요약해주고 어떻게 날씨가 변화되었는지도 제공해주었으면 해.
기상청에서도 이러한 정보를 찾아보고 정확한 정보를 제공해줘.


https://hermes-agent.nousresearch.com/docs/
https://docs.openclaw.ai/ko
헤르메스 에이전트와 오픈클로에서 하네스 엔지니어링에 사용하는 Skill 관리 매커니즘을 문서를 참고해서 나에게 상세하게 설명해줘.

현재 무슨 작업들이 진행중이야?

ACTIVE DOCS 미션 추출, 미션 상태 관리
파인더 디자인 작업

미션 풀, 내 작업, 팀원 작업 디비 연동
이전 컨텍스트 추적 및 유지..
하네스 엔지니어링, 워크플로

루프 엔지니어링 ..
컨텍스트를 어떻게 들고 있는지, 실행 구조 및 파이프라인

서브 에이전트 내용 확인 / 작업 조정, 권한에 따라 요청


설정에 따라 동기화 적용
diff , command 스타일 | bash 및 명령어 실행 UI
agent active




중단 이후 컨텍스트 초기화?  복구 작업

mcp -> 에이전트 커스텀 진행하며 개인적으로 워크플로 구축하기
채팅 mcp 사용 방법
컨텍스트 사용 ..


미션 워크플로 매핑

리팩토링
    각 모듈. 엔진 .  실행 앱 리팩토링
    프로젝트 구조
    테스틐 코드 작성
    피트니스 함수

mcp 반영한 plugin 구조 공개계약 재설계
애플리케이션 기본 mcp에 plugin mcp를 어떻게 다룰지
플러그인 내 의존성 및 서비스 의존성


.collab.artifact
workflow 구성 및 스킬 참조 ..
하네스 구성 흐름 저장소 동기화
각 에이전트 설정에 따라 Orchestrator가 지시한 작업에서 가져갈 수 있도록,
외에 구조적으로 설계된 flow에 태움
+ Orchestrator 판단에 따라 생성되는 subagent들..



좋아. 이후 작업 계획을 파악하고 계획에 맞춰 작업을 진행해주었으면 해.
이 과정에서 의견 상의가 필요한 부분이 있다면 작업을 중단하고 나와 충분한상의를 거쳐 계획에 반영한 뒤 작업을 이어가주었으면 좋겠어.

작업을 진행해줘. 


flow > AI 미션 워크플로 연동
설정 셋 워크플로 제한
AI 실시간 추론


프롬프트 엔지니어링
    .agent 구조

    


에이전트 작업 관리 및 개선          

RAG  ( 조금 더 찾아보기 .. )




에이전트 계층 정보..
https://blakecrosley.com/ko/blog/context-is-architecture

conversation 라우팅
https://ai-sdk.dev/docs/agents/workflows?utm_source=chatgpt.com#routing

컨텍스트 압축
https://blakecrosley.com/blog/ralph-agent-architecture

 > git push > 컨텍스트 압축 > 실제 기능 테스트해보기..
로컬 CLI, SDK 내장 도구 관측 연동 등


chat-gateway 리팩토링 > DI까지


1. react - team - workspace 
    - 디자인 작업도 같이 진행할 예정
2. chat-gateway - conversation - agent-runtime
    - 컨텍스트 엔지니어링 개선



컨텍스트 엔지니어링 스킬, 훅 , 에이전트 생성 .. 
프론트엔드 디자인 시안 받아보기 및 지침과 개선들? 
채팅 기능을 제외하고 모두 구현되어야 함.



https://github.com/microsoft/skills
https://github.com/orgs/anthropics/repositories



디자인.. 프론트 , 개발 도구 . 개발,.. 


/goal [chat-gateway](resources/plan/chat-gateway/) 문서의 내용을 확인해보고 현재 모듈이 제공하는 기능을 유지하면서 리팩토링을 진행하고 싶어. 

계획과 참고 문서대로 리팩토링이 될 수 있도록 진행해주고 만약 설계를 변경해야 하는 경우 작업을 중단하고 나에게 어떻게 모델이 수정될 수 있는지 상세하게 설명해줘야 해. 그 이후 작업을 이어갈 수 있었으면 좋겟어.

모호한 경우 문서의 내용 처럼 모듈이 표현될 수 있도록 문서를 다시 확인하고 구체적인 계획을 수립한 뒤 작업을 진행해야 해.

[chat-gateway](apps/services/chat-gateway/) 모듈의 리팩토링 작업을 진행하고 싶어. [chat-gateway-responsibility-boundary.md](resources/plan/chat-gateway/chat-gateway-responsibility-boundary.md)[chat-gateway-domain-collaboration-interface-draft.md](resources/plan/chat-gateway/chat-gateway-domain-collaboration-interface-draft.md)  계획 문서를 참고해서 작업을 시작해줘.



2. 기능 패치    
    - 
3. 추출 루프 - 기능 패치 워크플로 구축

4. 하네스 모니터 및 채팅 사용
5. 개발 - 모니터 도구 반영 워크플로 생성
6. 
 

 [agent-runtime-observer](/Users/judangs/project/personal/front/collab-mono/apps/web/agent-runtime-observer/) 에서 

1. 내가 작업하기 편한 디자인 편집 도구
2. 리액트 애플리케이션 프론트 페이지 개발 .. 