export type ProjectMeta = {
  id: string
  name: string
  description: string
  tags: string[]
  featured?: boolean
  liveUrl?: string | null
  nameEn: string
  descriptionEn: string
  why: string
  whyEn: string
  learned: string
  learnedEn: string
  auto?: boolean
  generatedAt?: string
  sourceHash?: string
}

export const PROJECT_META: Record<string, ProjectMeta> = {
  sushiro: {
    id: "sushiro",
    name: "壽司郎排隊",
    description:
      "實時追蹤全港壽司郎分店嘅叫號同等候時間，仲內置地圖同電話。等人排隊可以排得精明啲。",
    tags: ["Next.js", "shadcn/ui", "即時數據", "React"],
    featured: true,
    liveUrl: "https://sushiro-kohl.vercel.app",
    nameEn: "Sushiro Queue Watch",
    descriptionEn:
      "Real-time queue numbers and wait times for every Sushiro branch in Hong Kong, with maps and phone numbers built in. Queue smarter, eat happier.",
    why: "自己想食壽司，但唔想喺門口呆等。與其一直碌手機，不如將各分店叫號同等候時間整理成一個頁，出門前睇一眼就知邊間快。",
    whyEn:
      "I wanted sushi, but not the standing-around. Instead of refreshing my phone at the door, I put each branch's queue number and wait time on one page so I could pick before leaving.",
    learned: "學會將第三方資料當成唔可靠 input 處理：API 改格式、冇資料、資料過期都要有對策。亦練習將地圖、電話同等候資訊放喺同一個畫面，唔令用家來回切頁。",
    learnedEn:
      "Treating third-party data as unreliable input: changed schemas, missing values and stale responses all need a plan. I also practised putting maps, phone numbers and queue info on one screen instead of making people jump between tabs.",
  },
  weather: {
    id: "weather",
    name: "天氣報到",
    description:
      "靚仔天氣應用，一眼睇晒今日同未來幾日天氣，仲有雷達圖，出街前開一開就知點著衫。",
    tags: ["Next.js", "Tailwind", "API", "TypeScript"],
    featured: true,
    nameEn: "Weather Report",
    descriptionEn:
      "A clean weather app showing today and the coming days, complete with radar maps. One glance before heading out and you'll know what to wear.",
    why: "香港天氣講變就變，出門前想十秒內知今日會唔會落雨、聽日仲熱唔熱。現成網站好多資訊太密，所以自己做一個自己願意開嘅版本。",
    whyEn:
      "Hong Kong weather changes fast. I wanted a ten-second answer to 'will it rain, and is it still boiling tomorrow?' Most weather sites felt too dense, so I made one I'd actually open.",
    learned: "練習將大量天氣資料揀到剩低重要嘅部分：溫度、降雨、未來幾日同雷達圖。亦認真處理 loading 同 error state，因為 API 慢或者失效時，介面唔可以扮沒事。",
    learnedEn:
      "Cutting a lot of weather data down to the few things that matter: temperature, rain, the next few days and radar. I also took loading and error states seriously — an API being slow shouldn't make the UI pretend everything is fine.",
  },
  Transport: {
    id: "Transport",
    name: "交通速查",
    description:
      "港版交通小助手，睇實巴士同交通工具嘅動向，唔使喺巴士站乾等。",
    tags: ["JavaScript", "交通", "API", "Vite"],
    featured: true,
    nameEn: "Transport Quick Check",
    descriptionEn:
      "A Hong Kong transport helper that tracks buses and live movements, so you never wait at the stop wondering where the bus is.",
    why: "等巴士最難受嘅唔係等，而係唔知仲要等多耐。想將到站時間變成一眼睇完嘅資訊，尤其在手機上快快睇就走。",
    whyEn:
      "The hard part of waiting for a bus isn't the waiting, it's not knowing how much longer. I wanted arrival times I could read in one glance, especially on a phone.",
    learned: "學會將唔同來源嘅交通資料轉成同一種格式，同埋處理資料過期嘅情況。Mobile-first 排版好重要：等車嘅人唔會停低慢慢研究一個 dashboard。",
    learnedEn:
      "Normalising transport data from different sources into one shape, and deciding what to do when data is stale. Mobile-first layout mattered: nobody waits at a stop to study a dashboard.",
  },
  "2048-Stranger-Thing-": {
    id: "2048-Stranger-Thing-",
    name: "2048 怪奇物語",
    description:
      "經典 2048 遊戲配上《怪奇物語》主題，由顛倒世界（The Upside Down）到霓虹配色，中毒性十足。",
    tags: ["HTML", "CSS", "JavaScript", "遊戲"],
    featured: true,
    liveUrl: "https://2048-stranger-thing.vercel.app",
    nameEn: "2048 Stranger Things",
    descriptionEn:
      "The classic 2048 with a Stranger Things twist — from the Upside Down to neon colours, dangerously addictive.",
    why: "2048 本身已經好易上癮，加埋《怪奇物語》主題就變成一個送畀自己同朋友嘅小玩意。想證明簡單規則都可以靠配色同字體做出完全唔同嘅氣氛。",
    whyEn:
      "2048 is already addictive; adding a Stranger Things skin turned it into a small toy for me and my friends. I wanted to see if a simple ruleset could feel completely different through colour and type alone.",
    learned: "重溫咗 grid 移動同合併邏輯，亦發現動畫 timing 好影響手感：太快會混亂，太慢會拖。鍵盤同 touch 要一齊顧，唔可以只為滑鼠設計。",
    learnedEn:
      "Revisited the grid move/merge logic, and learned how much animation timing affects feel: too fast is confusing, too slow is sluggish. Keyboard and touch both needed attention — designing only for a mouse wasn't enough.",
  },
  Click_game: {
    id: "Click_game",
    name: "點擊大魔王",
    description:
      "純粹嘅點擊遊戲，睇你一秒可以撳幾多下，挑戰朋友嘅極速。",
    tags: ["JavaScript", "遊戲", "Canvas"],
    featured: true,
    nameEn: "Click Boss",
    descriptionEn:
      "A pure clicker game — see how many times you can click in one second and challenge your friends' limits.",
    why: "想試下整一個簡單嘅遊戲，唔需要規則解釋，開咗就玩。睇下一秒可以撳幾多下。",
    whyEn:
      "I wanted to try making a simple game with no rules to explain — open it and play. See how many clicks you can fit into one second.",
    learned: "練習處理高速點擊，同時避免 double-click 選字同手機 long-press 嘅干擾。亦學會分開「計算」同「繪畫」，畫面先唔會跟住 input 一齊抖。",
    learnedEn:
      "Handling very fast input without text selection or mobile long-press getting in the way, and separating game state from rendering so the screen doesn't jitter along with the clicks.",
  },
  "Todo-List": {
    id: "Todo-List",
    name: "待辦清單",
    description:
      "輕量待辦清單，加、剔、刪，簡單直接。做人最緊要齊整，寫 code 都係。",
    tags: ["JavaScript", "CRUD", "練習"],
    liveUrl: "https://todo-list-kappa-nine-49.vercel.app",
    nameEn: "Todo List",
    descriptionEn:
      "A lightweight todo list — add, tick, delete. Simple and direct. Stay tidy in life and in code.",
    why: "每個人都有一個待辦清單，但好多一用就煩。我想做一個只有加、剔、刪嘅版本，快到冇藉口唔用。",
    whyEn:
      "Everyone has a todo list, but many are annoying the moment you open them. I wanted one with just add, tick and delete — fast enough that there's no excuse not to use it.",
    learned: "呢個 project 用嚟打穩基礎：state 點更新、點樣保存到 localStorage、點樣處理空清單同重複項目。簡單嘢先最容易睇出自己 code 有幾亂。",
    learnedEn:
      "A basics project: how state updates, how to persist to localStorage, and what to do with an empty list or duplicates. Simple features expose messy code fastest.",
  },
  Travel: {
    id: "Travel",
    name: "旅行分帳",
    description:
      "同朋友去旅行最怕計數。幫你記低開支、分好邊個俾邊個，旅程完結一睇就知欠幾多，友誼永固。",
    tags: ["TypeScript", "React", "旅遊"],
    featured: true,
    liveUrl: "https://travel-split-murex.vercel.app",
    nameEn: "Travel Split",
    descriptionEn:
      "Trips are for fun, not arguing over money. Track shared expenses, see who owes whom, and settle up fairly when the trip ends.",
    why: "旅行最掃興嘅係返嚟先為咗幾十蚊計數。想將「邊個俾咗、邊個食咗」即刻記低，最後一按就知點樣結清，友誼比數學重要。",
    whyEn:
      "The worst part of a trip is arguing about money afterwards. I wanted to log who paid and who shared it as it happened, then settle in one tap — the friendship matters more than the arithmetic.",
    learned: "最難唔係加法，而係將分帳邏輯寫到唔會出錯：四捨五入、多人分攤、改錯帳都要處理。亦練習用 TypeScript 將資料形狀定義清楚，唔好靠記憶。",
    learnedEn:
      "The hard part wasn't addition; it was making the split logic reliable: rounding, splitting between several people and fixing mistakes. Defining the data shape in TypeScript beat relying on memory.",
  },
}

export const GITHUB_USERNAME = "TLamT"

export const GITHUB_HOME = `https://github.com/${GITHUB_USERNAME}`
