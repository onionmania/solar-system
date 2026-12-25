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

3D 라이브러리 three.js는 `lib/`에 들어 있어서 인터넷 없이 돌아가요. 로컬에서 볼 때는 `python3 -m http.server`처럼 간단한 서버로 열어야 해요.

## 앱으로 설치

주소로 열고 "홈 화면에 추가"(안드로이드는 "앱 설치")를 하면 앱처럼 전체 화면으로 열려요. 한 번 열면 인터넷이 없어도 돼요. 이 기능은 GitHub Pages 같은 https 주소에서만 켜져요.

파일을 고치거나 더한 뒤에는 `python3 tools-build-sw.py`를 실행해서 `sw.js`의 목록과 버전을 새로 만들어 주세요. 버전이 바뀌어야 이미 설치한 앱이 새 파일로 바뀌어요.

## 사진 출처

- 태양, 행성, 달, 별하늘: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0
- 위성, 왜소행성, 소행성, 혜성, 금성 구름: [Celestia 프로젝트](https://github.com/CelestiaProject/CelestiaContent) (NASA, JPL, USGS, ESA 자료 기반, 파일마다 이용 조건이 달라요)
- 명왕성과 카론은 CC BY-NC-SA 3.0이라 상업적 이용이 안 돼요.

## 글꼴

[Pretendard](https://github.com/orioncactus/pretendard) (SIL Open Font License 1.1)를 화면에 쓰는 글자만 골라 `lib/fonts/`에 내장했어요. 글을 많이 바꾼 뒤에는 `python3 tools-build-font.py 원본PretendardVariable.woff2`로 다시 만들고, `python3 tools-build-sw.py`도 실행하세요.

## 보기 좋게 / 진짜 그대로

아래 분류 줄 맨 앞 단추로 바꿔요. "진짜 그대로"에서는 행성 거리를 진짜 비율(AU)로, 자전과 위성 공전을 진짜 시간으로 보여 줘요. 천체 크기는 눈에 보이게 키워 두었고, 진짜 크기는 "크기 대보기"에서 볼 수 있어요. 값은 `data.js`의 `REAL_AU`, `SPIN_H`에 있어요.

## 우주 놀이

분류 줄 맨 앞의 "우주 놀이" 단추로 열어요. 빛·로켓 여행, 일식과 월식, 달 모양, 낮과 밤, 계절, 탐사선, 행성 속, 몸무게 재기, 별 크기 대보기, 퀴즈, 도장판이 있어요.

- `play-data.js`: 놀이에 나오는 글과 숫자, 퀴즈 문제 (글은 여기만 고치면 돼요)
- `acts.js`: 3D 장면, `models.js`: 로켓·탐사선·우주 비행사 모형, `play.js`: 메뉴·도장·퀴즈, `play.css`: 모양
- 도장은 그 기기의 브라우저에만 저장돼요.
- 행성 궤도는 미국 JPL의 2000년 기준 어림값으로 그린 타원이에요.
