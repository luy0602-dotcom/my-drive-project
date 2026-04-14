# AR Drive Prototype

React + MediaPipe + React Three Fiber 기반의 인터랙티브 도로 주행 체험형 웹 프로토타입입니다.

## 포함 기능

- 양손 운전대 각도 기반 좌우 조향
- 양손 주먹 인식 기반 가속과 2초 유지 부스트
- 손바닥 펼침 기반 브레이크
- 총모양 손 제스처 기반 메뉴 좌우 이동, 옵션 스크롤, 퀴즈 O/X 선택
- 얼굴 방향 기반 AR 스타일 시점 좌우/상하 이동
- Three.js 기반 야간 고속도로 씬과 랜덤 폭탄/차량/장애물/신호등/보행자
- 충돌 폭발 애니메이션, 화면 흔들림, 부스트 모션 라인
- 결과 화면과 안전 OX 퀴즈

## 실행

1. `npm install`
2. `npm run dev`

## 참고

MediaPipe 모델은 브라우저 실행 시 Google Storage에서 로드됩니다.
