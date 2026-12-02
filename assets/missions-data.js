/* Mission 详情数据：正文、步骤与成果。
   与 data.js 里的 missions 简表对应，这里放页面要用的完整内容。
   缺来源的地方写「待补」，不编。 */
window.CE = window.CE || {};
window.CE.missionDetail = {
  l3: {
    code: "L3",
    tag: "MAIN",
    phase: "climate",
    status: "wip",
    title: "k0079",
    subtitle: "k1154",
    who: "Kellie · Shawn",
    lede: "k1155",
    handbook: {
      en: "Reduce your climate change footprint",
      zh: "k1270",
      where: "k1271"
    },
    understanding: "k1272",
    plan: { text: "k1273", chart: {
      kind: "bar", unit: "trips",
      categories: [
        { zh: "10 月 打车", en: "Oct taxi" },
        { zh: "11 月 打车", en: "Nov taxi" },
        { zh: "10 月 地铁与骑行", en: "Oct metro & bike" },
        { zh: "11 月 地铁与骑行", en: "Nov metro & bike" }
      ],
      values: [24, 6, 17, 57],
      caption: "k1038"
    } },
    results: { note: "k1274", links: [
      { href: "evidence.html", label: "k1267" },
      { href: "artifacts.html", label: "k1268" }
    ] },
    sections: [
      {
        h: "k1156",
        p: "k1157"
      },
      {
        h: "k1158",
        p: "k1159"
      },
      {
        h: "k1160",
        p: "k1161"
      }
    ],
    outputs: [
      {
        img: "files/preview/ledger.png",
        caption: "k1162"
      }
    ],
    links: [
      { href: "evidence.html", label: "k1163" },
      { href: "story-our-climate.html", label: "k1164" }
    ]
  },

  m9: {
    code: "M9",
    tag: "OPTIONAL",
    phase: "climate",
    status: "done",
    title: "k0084",
    subtitle: "k1166",
    who: "Leo · Andrew",
    lede: "k1167",
    handbook: {
      en: "Learn how to make your own recycled paper",
      zh: "k1275",
      where: "k1276"
    },
    understanding: "k1277",
    plan: { text: "k1278", steps: ["k1171"] },
    results: { note: "k1279", links: [
      { href: "evidence.html", label: "k1267" },
      { href: "artifacts.html", label: "k1268" }
    ] },
    sections: [
      {
        h: "k1168",
        p: "k1169"
      },
      {
        h: "k1170",
        p: "k1171"
      },
      {
        h: "k1172",
        p: "k1173"
      }
    ],
    outputNote: "k1174",
    outputs: [
      { img: "assets/img/missions/m9-01.jpg", caption: "k1175" },
      { img: "assets/img/missions/m9-02.jpg", caption: "k1176" },
      { img: "assets/img/missions/m9-05.jpg", caption: "k1177" },
      { img: "assets/img/missions/m9-06.jpg", caption: "k1178" },
      { img: "assets/img/missions/m9-07.jpg", caption: "k1179" },
      { img: "assets/img/missions/m9-03.jpg", caption: "k1180" },
      { img: "assets/img/missions/m9-04.jpg", caption: "k1181" }
    ],
    links: [
      { href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx", label: "k1182" },
      { href: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pptx", label: "k1183" }
    ]
  },

  m10: {
    code: "M10",
    tag: "OPTIONAL",
    phase: "food",
    status: "done",
    title: "k0091",
    subtitle: "k1185",
    who: "Nathalie · Sunny",
    lede: "k1186",
    handbook: {
      en: "Find out how much paper and card is used in your school, how much goes in the bin and how much is recycled. What is the percentage reduction you have achieved?",
      zh: "k1280",
      where: "k1281"
    },
    understanding: "k1282",
    plan: { text: "k1283" },
    results: { note: "k1284", links: [
      { href: "evidence.html", label: "k1267" },
      { href: "artifacts.html", label: "k1268" }
    ] },
    sections: [
      {
        h: "k1187",
        p: "k1188"
      },
      {
        h: "k1189",
        p: "k1190"
      },
      {
        h: "k1191",
        p: "k1192"
      }
    ],
    outputs: [],
    links: []
  },

  m14: {
    code: "M14",
    tag: "OPTIONAL",
    phase: "world",
    status: "wip",
    title: "k0097",
    subtitle: "k1194",
    who: "Dora · Ann",
    lede: "k1195",
    handbook: {
      en: "3R: Reduce, Reuse, Recycle. Find out what can be recycled in your community and make sorting signs.",
      zh: "k1285",
      where: "k1286"
    },
    understanding: "k1287",
    plan: { text: "k1288" },
    results: { note: "k1289", links: [
      { href: "evidence.html", label: "k1267" },
      { href: "artifacts.html", label: "k1268" }
    ] },
    sections: [
      {
        h: "k1196",
        p: "k1197"
      },
      {
        h: "k1198",
        p: "k1199"
      },
      {
        h: "k1200",
        p: "k1201"
      }
    ],
    outputs: [],
    links: []
  }
};
