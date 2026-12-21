# 태양계 탐험

6살 아이를 위한 3D 태양계 탐험 웹. 태양, 행성, 위성, 왜소행성, 소행성, 혜성을 손으로 돌리고 확대하며 관찰해요.

- 한 손가락으로 돌리기, 두 손가락으로 확대·축소·이동, 천체를 눌러 날아가기
- 이름 옆 분류표(항성, 행성, 왜소행성, 위성, 소행성, 혜성, 띠)
- 크기 대보기, 시간 빠르기, 읽어 주기

## 구조

- `index.html` 화면과 스타일
- `app.js` 장면, 카메라, 조작
- `data.js` 천체 목록과 설명 (글을 고치거나 천체를 더할 때는 이 파일만)
- `shaders.js` 행성, 태양, 고리, 혜성 꼬리 그리기
- `tex/` 천체 사진

3D 라이브러리 three.js는 CDN에서 불러와요. 로컬에서 볼 때는 `python3 -m http.server`처럼 간단한 서버로 열어야 해요.

## 사진 출처

- 태양, 행성, 달, 별하늘: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0
- 위성, 왜소행성, 소행성, 혜성, 금성 구름: [Celestia 프로젝트](https://github.com/CelestiaProject/CelestiaContent) (NASA, JPL, USGS, ESA 자료 기반, 파일마다 이용 조건이 달라요)
- 명왕성과 카론은 CC BY-NC-SA 3.0이라 상업적 이용이 안 돼요.
