const templates = [
  {
    title: "流萤复刻前必看：抽取优先级和队伍搭配",
    cover: "https://picsum.photos/seed/hsr-firefly/640/420",
    likes: 48600,
    collects: 18320,
    comments: 2680,
    link: "https://www.xiaohongshu.com/explore/mock-firefly",
    ageHours: 3,
    author: "星铁攻略站"
  },
  {
    title: "新版本虚构叙事满星阵容，低练度也能抄",
    cover: "https://picsum.photos/seed/hsr-pure-fiction/640/420",
    likes: 32800,
    collects: 21400,
    comments: 1930,
    link: "https://www.xiaohongshu.com/explore/mock-fiction",
    ageHours: 8,
    author: "列车配队员"
  },
  {
    title: "星期日光锥实测：这些角色提升最明显",
    cover: "https://picsum.photos/seed/hsr-lightcone/640/420",
    likes: 21900,
    collects: 12200,
    comments: 1190,
    link: "https://www.xiaohongshu.com/explore/mock-lightcone",
    ageHours: 16,
    author: "开拓者笔记"
  },
  {
    title: "星穹铁道拍照打卡点位合集，空间站也能出片",
    cover: "https://picsum.photos/seed/hsr-photo/640/420",
    likes: 16800,
    collects: 9700,
    comments: 820,
    link: "https://www.xiaohongshu.com/explore/mock-photo",
    ageHours: 28,
    author: "银河摄影棚"
  },
  {
    title: "椒丘养成材料路线，一张图备齐",
    cover: "https://picsum.photos/seed/hsr-farming/640/420",
    likes: 27500,
    collects: 30100,
    comments: 1350,
    link: "https://www.xiaohongshu.com/explore/mock-farming",
    ageHours: 58,
    author: "材料规划师"
  },
  {
    title: "混沌回忆 12 层站位细节，别再少一轮伤害",
    cover: "https://picsum.photos/seed/hsr-moc/640/420",
    likes: 24200,
    collects: 17600,
    comments: 1660,
    link: "https://www.xiaohongshu.com/explore/mock-moc",
    ageHours: 86,
    author: "忘却之庭助教"
  },
  {
    title: "入坑 30 天资源规划：体力、星琼和遗器怎么花",
    cover: "https://picsum.photos/seed/hsr-beginner/640/420",
    likes: 38600,
    collects: 42100,
    comments: 3100,
    link: "https://www.xiaohongshu.com/explore/mock-beginner",
    ageHours: 142,
    author: "新手列车长"
  },
  {
    title: "砂金遗器毕业线：防御、速度、暴击该怎么平衡",
    cover: "https://picsum.photos/seed/hsr-aven/640/420",
    likes: 20600,
    collects: 15500,
    comments: 980,
    link: "https://www.xiaohongshu.com/explore/mock-aven",
    ageHours: 184,
    author: "遗器统计局"
  },
  {
    title: "匹诺康尼剧情伏笔整理，看完再刷一遍主线",
    cover: "https://picsum.photos/seed/hsr-penacony/640/420",
    likes: 44100,
    collects: 28700,
    comments: 4820,
    link: "https://www.xiaohongshu.com/explore/mock-story",
    ageHours: 310,
    author: "剧情放映室"
  },
  {
    title: "月度二创热梗盘点：开拓者都在玩什么",
    cover: "https://picsum.photos/seed/hsr-meme/640/420",
    likes: 59800,
    collects: 22600,
    comments: 7560,
    link: "https://www.xiaohongshu.com/explore/mock-meme",
    ageHours: 520,
    author: "银河热梗所"
  }
];

export class MockRedbookSource {
  constructor(now = () => new Date()) {
    this.name = "mock";
    this.now = now;
  }

  async search({ keyword }) {
    const baseTime = this.now().getTime();

    return templates.map((item, index) => ({
      id: `mock-${index + 1}`,
      title: item.title,
      cover: item.cover,
      likes: item.likes + keyword.length * 37,
      collects: item.collects + keyword.length * 19,
      comments: item.comments + keyword.length * 7,
      link: "",
      publishedAt: new Date(baseTime - item.ageHours * 60 * 60 * 1000).toISOString(),
      author: item.author,
      keyword,
      source: this.name
    }));
  }
}
