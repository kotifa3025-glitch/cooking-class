/* ===================================================================
   recipes.js - 요리 데이터 (선생님이 고치는 파일)
   -------------------------------------------------------------------
   * 먼저 이 파일을 복사해서 백업해 두세요.
   * 값(글자, 숫자)만 바꾸세요. 따옴표 "" 와 쉼표 , 를 지워지지 않게 조심하세요.
   * 마지막 항목 뒤에는 쉼표를 쓰지 않습니다.
   * 한 줄 글은 20자 이내 (이모지 제외). 어른과 함께 보세요.
   * 고친 뒤 tools/validate-recipes.js 를 node 로 실행하면 틀린 곳을 알려 줍니다.
   * 요리 추가: recipes 목록 맨 아래에 요리 하나를 복사해서 붙이고 id/이름/재료를 바꿉니다.
   * easy (선택): 난이도 "쉬움"에서만 쓰는 간소 버전. ingredients=재료 5개 이내(꼭 필요한 재료),
     prep=손질 2개 이내(id), cook=요리 순서 2~4개(id, 시작-중간-끝 포함). 없으면 자동으로 줄입니다.
     보통·도전은 이 값을 쓰지 않고 전체를 그대로 보여 줍니다.
   * 표시: "개발 추가" = SPEC에 없어 개발자가 일반 상식으로 채운 값 (교사 확인 필요)
   ================================================================= */
window.COOK_DATA = {
  "difficulty": {
    "easy":      { "label": "쉬움", "desc": "재료를 한 가지씩, 단계를 줄여서 물어요. 정답이 계속 반짝여요.", "pickCards": 2, "toolChoices": 2, "cookChoices": 2, "alwaysGlow": true,  "hintButton": true,  "checklist": "full", "showProgress": true },
    "normal":    { "label": "보통", "desc": "재료를 섞어서 보여줘요. 힌트는 💡를 눌러야 나와요.", "pickCards": 0, "toolChoices": 3, "cookChoices": 3, "alwaysGlow": false, "hintButton": true,  "checklist": "full", "showProgress": true },
    "challenge": { "label": "도전", "desc": "힌트 없이 만들어요. 레시피를 안 보고 해요.", "pickCards": 0, "toolChoices": 3, "cookChoices": 3, "alwaysGlow": false, "hintButton": false, "checklist": "dots", "showProgress": false }
  },

  "items": {
    "nori": { "name": "김", "emoji": "⬛" },
    "rice": { "name": "밥", "emoji": "🍚" },
    "danmuji": { "name": "단무지", "emoji": "🟡" },
    "ham": { "name": "햄", "emoji": "🍖" },
    "egg": { "name": "달걀", "emoji": "🥚" },
    "carrot": { "name": "당근", "emoji": "🥕" },
    "spinach": { "name": "시금치", "emoji": "🥬" },
    "cucumber": { "name": "오이", "emoji": "🥒" },
    "sesameoil": { "name": "참기름", "emoji": "🛢️" },
    "salt": { "name": "소금", "emoji": "🧂" },
    "milk": { "name": "우유", "emoji": "🥛" },
    "cheese": { "name": "치즈", "emoji": "🧀" },
    "ramen": { "name": "라면", "emoji": "🍜" },
    "tteok": { "name": "떡", "emoji": "🍡" },
    "eomuk": { "name": "어묵", "emoji": "🍢" },
    "daepa": { "name": "대파", "emoji": "🌿" },
    "gochujang": { "name": "고추장", "emoji": "🌶️" },
    "sugar": { "name": "설탕", "emoji": "🍬" },
    "soy": { "name": "간장", "emoji": "🍶" },
    "water": { "name": "물", "emoji": "💧" },
    "boiledegg": { "name": "삶은 달걀", "emoji": "🥚" },
    "bread": { "name": "식빵", "emoji": "🍞" },
    "onion": { "name": "양파", "emoji": "🧅" },
    "oil": { "name": "식용유", "emoji": "🧴" },
    "noodle": { "name": "면", "emoji": "🍜" },
    "ketchup": { "name": "케첩", "emoji": "🍅" },
    "spaghetti": { "name": "스파게티면", "emoji": "🍝" },
    "tomatosauce": { "name": "토마토소스", "emoji": "🥫" },
    "garlic": { "name": "마늘", "emoji": "🧄" },
    "sausage": { "name": "소시지", "emoji": "🌭" },
    "bacon": { "name": "베이컨", "emoji": "🥓" },
    "oliveoil": { "name": "올리브유", "emoji": "🧴" },
    "bun": { "name": "햄버거 빵", "emoji": "🥯" },
    "patty": { "name": "소고기 패티", "emoji": "🥩" },
    "lettuce": { "name": "양상추", "emoji": "🥬" },
    "tomato": { "name": "토마토", "emoji": "🍅" },
    "potato": { "name": "감자", "emoji": "🥔" },
    "jeonmix": { "name": "부침가루", "emoji": "🥣" }
  },

  "tools": {
    "knife":     { "name": "칼",     "emoji": "🔪", "safety": "knife" },
    "scissors":  { "name": "가위",   "emoji": "✂️", "safety": "knife" },
    "peeler":    { "name": "필러",   "emoji": "🔧", "safety": "knife" },
    "spoon":     { "name": "숟가락", "emoji": "🥄", "safety": null },
    "chopsticks":{ "name": "젓가락", "emoji": "🥢", "safety": null },
    "water":     { "name": "물",     "emoji": "🚿", "safety": null },
    "strainer":  { "name": "채반",   "emoji": "🕸️", "safety": null },
    "hand":      { "name": "손",     "emoji": "🤲", "safety": null },
    "pan":       { "name": "프라이팬","emoji": "🍳", "safety": "fire" },
    "pot":       { "name": "냄비",   "emoji": "🍲", "safety": "fire" }
  },

  "recipes": [
    {
      "id": "gimbap", "name": "김밥", "emoji": "🍙", "intro": "돌돌 말아 김밥을 만들어요", "vessel": "🍱",
      "ingredients": [
        { "item": "nori", "required": true }, { "item": "rice", "required": true },
        { "item": "danmuji", "required": true }, { "item": "ham", "required": true },
        { "item": "egg", "required": true }, { "item": "carrot", "required": true },
        { "item": "spinach", "required": true, "altOf": "cucumber" },
        { "item": "sesameoil", "required": true }, { "item": "salt", "required": true }
      ],
      "decoys": ["milk", "cheese", "ramen"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "당근 채썰기", "target": "carrot", "tool": "knife", "toolDecoys": ["spoon", "scissors"], "after": "🥕🥕🥕", "form": "가늘게 썰렸어요" },
        { "id": "p2", "specRef": "손질#2", "label": "햄 길게 썰기", "target": "ham", "tool": "knife", "toolDecoys": ["spoon", "chopsticks"], "after": "🍖🍖", "form": "길게 썰렸어요" },
        { "id": "p3", "specRef": "손질#3", "label": "달걀 풀기", "target": "egg", "tool": "chopsticks", "toolDecoys": ["knife", "peeler"], "after": "🥣", "form": "달걀이 풀렸어요" },
        { "id": "p4", "specRef": "손질#3", "label": "달걀 지단 부치기", "target": "egg", "tool": "pan", "toolDecoys": ["strainer", "spoon"], "after": "🟨", "form": "노란 지단이 됐어요" },
        { "id": "p5", "specRef": "손질#3", "label": "지단 길게 썰기", "target": "egg", "tool": "knife", "toolDecoys": ["spoon", "hand"], "after": "🟨🟨🟨", "form": "길게 썰렸어요" },
        { "id": "p6", "specRef": "손질#4", "label": "시금치 데치기", "target": "spinach", "tool": "pot", "toolDecoys": ["knife", "peeler"], "only": "spinach", "after": "🥬", "form": "부드러워졌어요" },
        { "id": "p7", "specRef": "손질#4", "label": "시금치 무치기", "target": "spinach", "tool": "hand", "toolDecoys": ["knife", "strainer"], "only": "spinach", "after": "🥬", "form": "맛있게 무쳤어요" },
        { "id": "p8", "specRef": "손질#4", "label": "오이 썰어 무치기", "target": "cucumber", "tool": "knife", "toolDecoys": ["spoon", "pot"], "only": "cucumber", "after": "🥒🥒🥒", "form": "썰어서 무쳤어요" },
        { "id": "p9", "specRef": "손질#5", "label": "밥에 참기름·소금 섞기", "target": "rice", "tool": "spoon", "toolDecoys": ["knife", "scissors"], "after": "🍚", "form": "고소하게 섞였어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "김 펴기", "art": "⬛", "heat": 0, "time": null, "safety": null, "decoys": ["c4", "c6"] },
        { "id": "c2", "specRef": "요리#2", "label": "밥 얇게 펴기", "art": "🍚", "heat": 0, "time": null, "safety": null, "decoys": ["c5", "c6"] },
        { "id": "c3", "specRef": "요리#3", "label": "재료 나란히 올리기", "art": "🥕🥚🍖", "heat": 0, "time": null, "safety": null, "decoys": ["c6", "c4"] },
        { "id": "c4", "specRef": "요리#4", "label": "돌돌 말기", "art": "🍙", "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c6"] },
        { "id": "c5", "specRef": "요리#5", "label": "참기름 바르기", "art": "🛢️", "heat": 0, "time": null, "safety": null, "decoys": ["c2", "c1"] },
        { "id": "c6", "specRef": "요리#6", "label": "한 입 크기로 썰기", "art": "🍙🍙🍙", "heat": 0, "time": null, "safety": "knife", "decoys": ["c1", "c3"] }
      ],
      "easy": { "ingredients": ["nori", "rice", "ham", "egg", "carrot"], "prep": ["p1", "p2"], "cook": ["c1", "c2", "c3", "c4"] },
      "result": { "emoji": "🍙" }
    },
    {
      "id": "tteokbokki", "name": "떡볶이", "emoji": "🌶️", "intro": "매콤달콤 떡볶이를 만들어요", "vessel": "🍲",
      "ingredients": [
        { "item": "tteok", "required": true }, { "item": "eomuk", "required": true },
        { "item": "daepa", "required": true }, { "item": "gochujang", "required": true },
        { "item": "sugar", "required": true }, { "item": "soy", "required": true },
        { "item": "water", "required": true }, { "item": "boiledegg", "required": false }
      ],
      "decoys": ["milk", "bread", "nori"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "떡 물에 씻기", "target": "tteok", "tool": "water", "toolDecoys": ["knife", "scissors"], "after": "🍡", "form": "깨끗해졌어요" },
        { "id": "p2", "specRef": "손질#2", "label": "어묵 먹기 좋게 자르기", "target": "eomuk", "tool": "scissors", "toolDecoys": ["spoon", "water"], "after": "🍢🍢🍢", "form": "먹기 좋게 잘렸어요" },
        { "id": "p3", "specRef": "손질#3", "label": "대파 썰기", "target": "daepa", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🌿🌿🌿", "form": "송송 썰렸어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "냄비에 물 붓기", "art": "💧", "heat": 0, "time": null, "safety": null, "decoys": ["c7", "c5"] },
        { "id": "c2", "specRef": "요리#2", "label": "고추장·설탕·간장 넣고 풀기", "art": "🌶️", "heat": 0, "time": null, "safety": null, "decoys": ["c7", "c6"] },
        { "id": "c3", "specRef": "요리#3", "label": "끓이기", "art": "♨️", "heat": 3, "time": "short", "safety": "fire", "decoys": ["c7", "c6"] },
        { "id": "c4", "specRef": "요리#4", "label": "떡·어묵 넣기", "art": "🍡🍢", "extra": { "boiledegg": "🥚" }, "heat": 2, "time": null, "safety": "fire", "decoys": ["c1", "c7"] },
        { "id": "c5", "specRef": "요리#5", "label": "저어가며 끓이기", "art": "🥄", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c1", "c7"] },
        { "id": "c6", "specRef": "요리#6", "label": "대파 넣기", "art": "🌿", "heat": 2, "time": null, "safety": "fire", "decoys": ["c1", "c2"] },
        { "id": "c7", "specRef": "요리#7", "label": "불 끄기", "art": "✅", "heat": 0, "time": null, "safety": "fire", "decoys": ["c1", "c2"] }
      ],
      "easy": { "ingredients": ["tteok", "eomuk", "gochujang", "water"], "prep": ["p1", "p2"], "cook": ["c1", "c2", "c4", "c7"] },
      "result": { "emoji": "🌶️" }
    },
    {
      "id": "friedrice", "name": "볶음밥", "emoji": "🍳", "intro": "고슬고슬 볶음밥을 만들어요", "vessel": "🍳",
      "ingredients": [
        { "item": "rice", "required": true }, { "item": "egg", "required": true },
        { "item": "carrot", "required": true }, { "item": "onion", "required": true },
        { "item": "daepa", "required": true }, { "item": "ham", "required": true },
        { "item": "oil", "required": true }, { "item": "soy", "required": true },
        { "item": "salt", "required": true }
      ],
      "decoys": ["noodle", "milk", "ketchup"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "당근 작게 깍둑썰기", "target": "carrot", "tool": "knife", "toolDecoys": ["spoon", "scissors"], "after": "🥕🥕🥕", "form": "작게 썰렸어요" },
        { "id": "p2", "specRef": "손질#1", "label": "양파 작게 깍둑썰기", "target": "onion", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🧅🧅🧅", "form": "작게 썰렸어요" },
        { "id": "p3", "specRef": "손질#1", "label": "햄 작게 깍둑썰기", "target": "ham", "tool": "knife", "toolDecoys": ["spoon", "chopsticks"], "after": "🍖🍖🍖", "form": "작게 썰렸어요" },
        { "id": "p4", "specRef": "손질#2", "label": "대파 송송 썰기", "target": "daepa", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🌿🌿🌿", "form": "송송 썰렸어요" },
        { "id": "p5", "specRef": "손질#3", "label": "달걀 풀기", "target": "egg", "tool": "chopsticks", "toolDecoys": ["knife", "peeler"], "after": "🥣", "form": "달걀이 풀렸어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "팬에 기름 두르기", "art": "🧴", "heat": 2, "time": null, "safety": "fire", "decoys": ["c6", "c7"] },
        { "id": "c2", "specRef": "요리#2", "label": "달걀 스크램블", "art": "🥚", "heat": 2, "time": "short", "safety": "fire", "decoys": ["c5", "c7"] },
        { "id": "c3", "specRef": "요리#3", "label": "채소·햄 볶기", "art": "🥕🧅🍖", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c7", "c1"] },
        { "id": "c4", "specRef": "요리#4", "label": "밥 넣기", "art": "🍚", "heat": 2, "time": null, "safety": "fire", "decoys": ["c7", "c2"] },
        { "id": "c5", "specRef": "요리#5", "label": "간장·소금 간하기", "art": "🧂", "heat": 2, "time": null, "safety": "fire", "decoys": ["c1", "c7"] },
        { "id": "c6", "specRef": "요리#6", "label": "골고루 볶기", "art": "🥄", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c1", "c2"] },
        { "id": "c7", "specRef": "요리#7", "label": "그릇에 담기", "art": "🍽️", "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c2"] }
      ],
      "easy": { "ingredients": ["rice", "egg", "carrot", "onion", "ham"], "prep": ["p1", "p5"], "cook": ["c2", "c3", "c4", "c7"] },
      "result": { "emoji": "🍳" }
    },
    {
      "id": "pasta", "name": "파스타", "emoji": "🍝", "intro": "토마토 파스타를 만들어요", "vessel": "🍲",
      "ingredients": [
        { "item": "spaghetti", "required": true }, { "item": "tomatosauce", "required": true },
        { "item": "onion", "required": true }, { "item": "garlic", "required": true },
        { "item": "sausage", "required": true, "altOf": "bacon" },
        { "item": "oliveoil", "required": true }, { "item": "salt", "required": true }
      ],
      "decoys": ["rice", "gochujang", "nori"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "양파 다지기", "target": "onion", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🧅", "form": "잘게 다졌어요" },
        { "id": "p2", "specRef": "손질#2", "label": "마늘 편썰기", "target": "garlic", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🧄🧄", "form": "납작하게 썰렸어요" },
        { "id": "p3", "specRef": "손질#3", "label": "{sausage} 썰기", "target": "sausage", "tool": "knife", "toolDecoys": ["spoon", "chopsticks"], "after": "🌭🌭🌭", "form": "동그랗게 썰렸어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "냄비에 물 끓이기", "art": "♨️", "heat": 3, "time": "short", "safety": "fire", "decoys": ["c8", "c4"] },
        { "id": "c2", "specRef": "요리#2", "label": "소금 넣기", "art": "🧂", "heat": 3, "time": null, "safety": "fire", "decoys": ["c8", "c7"] },
        { "id": "c3", "specRef": "요리#3", "label": "면 삶기", "art": "🍝", "heat": 3, "time": "long", "timer": true, "safety": "fire", "decoys": ["c8", "c6"] },
        { "id": "c4", "specRef": "요리#4", "label": "면 건지기", "art": "🕸️", "heat": 2, "time": null, "safety": "fire", "decoys": ["c1", "c8"] },
        { "id": "c5", "specRef": "요리#5", "label": "팬에 올리브유·마늘·양파·{sausage} 볶기", "art": "🧴🧄🧅", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c8", "c7"] },
        { "id": "c6", "specRef": "요리#6", "label": "토마토소스 넣기", "art": "🥫", "heat": 2, "time": null, "safety": "fire", "decoys": ["c1", "c8"] },
        { "id": "c7", "specRef": "요리#7", "label": "면 넣고 버무리기", "art": "🍝", "heat": 2, "time": "short", "safety": "fire", "decoys": ["c1", "c2"] },
        { "id": "c8", "specRef": "요리#8", "label": "접시에 담기", "art": "🍽️", "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c2"] }
      ],
      "easy": { "ingredients": ["spaghetti", "tomatosauce", "onion", "garlic", "sausage"], "prep": ["p1", "p3"], "cook": ["c3", "c5", "c6", "c8"] },
      "result": { "emoji": "🍝" }
    },
    {
      "id": "cheeseburger", "name": "치즈햄버거", "emoji": "🍔", "intro": "치즈햄버거를 쌓아서 만들어요", "vessel": "🍽️",
      "ingredients": [
        { "item": "bun", "required": true }, { "item": "patty", "required": true },
        { "item": "cheese", "required": true }, { "item": "lettuce", "required": true },
        { "item": "tomato", "required": true }, { "item": "onion", "required": true },
        { "item": "ketchup", "required": true }, { "item": "oil", "required": true }
      ],
      "decoys": ["nori", "rice", "eomuk"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "양상추 씻기", "target": "lettuce", "tool": "water", "toolDecoys": ["knife", "spoon"], "after": "🥬", "form": "깨끗해졌어요" },
        { "id": "p2", "specRef": "손질#1", "label": "양상추 찢기", "target": "lettuce", "tool": "hand", "toolDecoys": ["knife", "pan"], "after": "🥬🥬", "form": "먹기 좋게 찢겼어요" },
        { "id": "p3", "specRef": "손질#2", "label": "토마토 동그랗게 썰기", "target": "tomato", "tool": "knife", "toolDecoys": ["spoon", "hand"], "after": "🍅🍅🍅", "form": "동그랗게 썰렸어요" },
        { "id": "p4", "specRef": "손질#3", "label": "양파 동그랗게 썰기", "target": "onion", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🧅🧅🧅", "form": "동그랗게 썰렸어요" },
        { "id": "p5", "specRef": "손질#4", "label": "빵 반으로 가르기", "target": "bun", "tool": "knife", "toolDecoys": ["spoon", "water"], "after": "🥯🥯", "form": "반으로 갈라졌어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "팬에 기름 두르기", "art": "🧴", "heat": 2, "time": null, "safety": "fire", "decoys": ["c11", "c5"] },
        { "id": "c2", "specRef": "요리#2", "label": "패티 굽기", "art": "🥩", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c10", "c11"] },
        { "id": "c3", "specRef": "요리#3", "label": "뒤집기", "art": "🥩", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c1", "c11"] },
        { "id": "c4", "specRef": "요리#4", "label": "치즈 올려 녹이기", "art": "🧀", "heat": 1, "time": "short", "safety": "fire", "decoys": ["c1", "c10"] },
        { "id": "c5", "specRef": "요리#5", "label": "빵 살짝 굽기", "art": "🥯", "heat": 1, "time": "short", "safety": "fire", "decoys": ["c1", "c3"] },
        { "id": "c6", "specRef": "요리#6", "label": "빵 올리기", "art": "🥯", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c10", "c11"] },
        { "id": "c7", "specRef": "요리#7", "label": "양상추 올리기", "art": "🥬", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c11", "c10"] },
        { "id": "c8", "specRef": "요리#8", "label": "패티와 치즈 올리기", "art": "🥩🧀", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c11", "c1"] },
        { "id": "c9", "specRef": "요리#9", "label": "토마토·양파 올리기", "art": "🍅🧅", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c11", "c1"] },
        { "id": "c10", "specRef": "요리#10", "label": "케첩 뿌리기", "art": "🍅", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c2"] },
        { "id": "c11", "specRef": "요리#11", "label": "빵 덮기", "art": "🥯", "stack": true, "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c2"] }
      ],
      "easy": { "ingredients": ["bun", "patty", "cheese", "lettuce"], "prep": ["p1", "p5"], "cook": ["c2", "c6", "c8", "c11"] },
      "result": { "emoji": "🍔" }
    },
    {
      "id": "potatojeon", "name": "채감자전", "emoji": "🥔", "intro": "바삭한 채감자전을 만들어요", "vessel": "🍳",
      "ingredients": [
        { "item": "potato", "required": true }, { "item": "salt", "required": true },
        { "item": "oil", "required": true }, { "item": "jeonmix", "required": false, "note": "조금" }
      ],
      "decoys": ["milk", "cheese", "ramen"],
      "prep": [
        { "id": "p1", "specRef": "손질#1", "label": "감자 씻기", "target": "potato", "tool": "water", "toolDecoys": ["knife", "peeler"], "after": "🥔", "form": "깨끗해졌어요" },
        { "id": "p2", "specRef": "손질#2", "label": "감자 껍질 벗기기", "target": "potato", "tool": "peeler", "toolDecoys": ["spoon", "scissors"], "after": "🟨", "form": "껍질이 벗겨졌어요" },
        { "id": "p3", "specRef": "손질#3", "label": "감자 가늘게 채썰기", "target": "potato", "tool": "knife", "toolDecoys": ["spoon", "scissors"], "after": "🟨🟨🟨", "form": "가늘게 썰렸어요" },
        { "id": "p4", "specRef": "손질#4", "label": "감자 찬물에 담갔다 물기 빼기", "target": "potato", "tool": "strainer", "toolDecoys": ["spoon", "knife"], "after": "🟨🟨🟨", "form": "물기가 빠졌어요" },
        { "id": "p5", "specRef": "손질#5", "label": "소금 약간 섞기", "target": "potato", "tool": "spoon", "toolDecoys": ["knife", "strainer"], "extra": { "jeonmix": "⚪" }, "after": "🟨🟨🟨", "form": "소금이 섞였어요" }
      ],
      "cook": [
        { "id": "c1", "specRef": "요리#1", "label": "팬에 기름 두르기", "art": "🧴", "heat": 2, "time": null, "safety": "fire", "decoys": ["c6", "c4"] },
        { "id": "c2", "specRef": "요리#2", "label": "감자채 얇게 펴기", "art": "🟨🟨🟨", "heat": 2, "time": null, "safety": "fire", "decoys": ["c5", "c6"] },
        { "id": "c3", "specRef": "요리#3", "label": "앞면 노릇하게 굽기", "art": "🟫", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c4", "c6"] },
        { "id": "c4", "specRef": "요리#4", "label": "뒤집기", "art": "🔄", "heat": 2, "time": null, "safety": "fire", "decoys": ["c6", "c1"] },
        { "id": "c5", "specRef": "요리#5", "label": "뒷면 굽기", "art": "🟫", "heat": 2, "time": "mid", "safety": "fire", "decoys": ["c1", "c2"] },
        { "id": "c6", "specRef": "요리#6", "label": "접시에 담기", "art": "🍽️", "heat": 0, "time": null, "safety": null, "decoys": ["c1", "c3"] }
      ],
      "easy": { "ingredients": ["potato", "salt", "oil"], "prep": ["p2", "p3"], "cook": ["c1", "c3", "c4", "c6"] },
      "result": { "emoji": "🥔" }
    }
  ]
};
