# city: 관악구 3D

플레이: https://yj-yu.github.io/city/

서울 관악구 전체를 실제 지도·고도·건물 자료로 세운 웹 3D 월드입니다. 걷고, 차를 몰고, 날 수 있습니다. Vite + Three.js.

    npm install
    npm run dev        # http://localhost:5199
    npm run data       # (선택) 원자료를 다시 받아 public/data를 새로 만든다

- 조작: WASD 이동, Shift 달리기, Space 점프, F 차 타기, G 날기, K 옷 바꾸기, M 큰 지도(눌러서 순간이동)
- 건물 32,000여 채: OpenStreetMap 바닥 모양 + Overture Maps 기계학습 바닥 모양. 높이는 자료에 있으면 쓰고, 없으면 바닥 면적과 용도로 추정
- 길 7,900여 개: OpenStreetMap. 큰길 밑 지형은 고도 자료의 혹을 펴서 고르게
- 지형: AWS Terrain Tiles (z14)
- 서울대 관악캠퍼스: gwanak-rpg의 캠퍼스 장면을 실제 자리에 놓음 (아래)

## 자료 만들기

| 단계 | 스크립트 | 결과 |
|---|---|---|
| 길·건물·땅 종류 | `scripts/fetch-osm.mjs` | `raw/osm.json` |
| 고도 | `scripts/fetch-terrain.mjs` | `raw/terrain/` |
| 건물 바닥 보강 | `scripts/fetch-overture.mjs` (DuckDB) | `raw/overture/buildings.json` |
| 합치기 | `scripts/build-data.mjs` | `public/data/world.json`, `height.bin`, `cover.bin` |
| 겹침 점검·정리 | `scripts/audit-conflicts.mjs [--fix]` | `audit/conflicts.json`, `audit/inventory.json` |

건물끼리, 건물과 차도, 캠퍼스와 바깥 건물·길이 겹치지 않게 `--fix`가 정리합니다. 점검 결과는 0건이어야 합니다.

## 실제와 대조하기

브라우저 콘솔에서 `__game.shot(위도, 경도, 방위, 눈높이, 숙임, 시야각)`을 부르면 가장 가까운 길 위에서 그 방향으로 화면을 찍습니다. 거리뷰와 같은 자리·방향으로 맞춰 비교하고, 결과는 `audit/streetview.md`에 남깁니다. `__game.endShot()`으로 돌아옵니다.

## 서울대 관악캠퍼스 (gwanak-rpg 장면)

캠퍼스 안은 gwanak-rpg의 장면을 내보내 실제 자리에 놓습니다 (`src/snu.js`, 캠퍼스 2.5 km 안에 들어오면 받음). 내보낸 GLB(68 MB)는 `public/snu/snu.glb`에 있고, 다시 만들 때는 아래 순서를 따릅니다.

1. `node tools/snu-export-server.mjs <gwanak-rpg 경로>`를 켜고 `http://localhost:5288/index.html`에서 내보내기 스크립트를 돌린다 → `raw/snu/snu-*.glb`, `snu-height.bin`
2. gwanak-rpg의 `campus.json`에서 경계와 건물 바닥을 `raw/snu/campus.json`으로 옮긴다
3. 합치고 줄이기: `gltf-transform merge` → `dedup` → `resize 512` → `meshopt` → `public/snu/snu.glb`
4. `node scripts/build-data.mjs`: 캠퍼스 안의 바깥 건물과 길을 걷어 내고 지형을 캠퍼스 높이에 맞춘다

## 라이선스와 자료 출처

코드는 MIT입니다 (`LICENSE`). 지도 자료는 © OpenStreetMap contributors, Overture Maps Foundation (ODbL-1.0), 고도는 AWS Terrain Tiles입니다.
