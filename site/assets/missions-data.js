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
      en: "k1270",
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
        img: "assets/img/ledger.jpg",
        caption: "k1162"
      }
    ],
    links: [
      { href: "evidence.html", label: "k1163" },
      { href: "story-our-climate.html", label: "k1164" }
    ],
    // 详情页的完整版：分节 + 数字卡 + 图表 + 证据图。内容与数字都取自已有核定记录，
    // 缺的地方写「待补」，不编。
    detail: [
      { no: "01", type: "handbook", h: "k1260" },
      { no: "02", h: "k1261", p: ["k1272"] },
      {
        no: "03", h: "k1331", p: ["k1332", "k1333", "k1334"]
      },
      {
        no: "04", h: "k1335", p: ["k1336"],
        metrics: [
          { v: "¥211.66", label: "k1337" },
          { v: "¥60.20", label: "k1338" },
          { v: "¥151.46", label: "k1339" },
          { v: "¥788.51", label: "k1340" }
        ]
      },
      {
        no: "05", h: "k1341", p: ["k1342"],
        charts: [
          {
            rows: [
              { label: "k0545", val: "k0546", pct: 100, ghost: true },
              { label: "k0547", val: "k0548", pct: 17.7 },
              { label: "k0848", val: "k0550", pct: 6.4, ghost: true },
              { label: "k0850", val: "k0552", pct: 23.4 }
            ],
            legend: ["k0852", "k0554"],
            caption: "k1343"
          },
          {
            rows: [
              { label: "k0545", val: "k1344", pct: 42.1, ghost: true },
              { label: "k0547", val: "k1345", pct: 10.5 },
              { label: "k0848", val: "k1346", pct: 29.8, ghost: true },
              { label: "k0850", val: "k1347", pct: 100 }
            ],
            caption: "k1348"
          }
        ]
      },
      {
        no: "06", h: "k1349", p: ["k1350"],
        figure: { img: "assets/img/ledger.jpg", caption: "k1351" }
      },
      { no: "07", h: "k1352", p: ["k1353"], note: "k1354" },
      {
        no: "08", h: "k1355", p: ["k1356"], links: [
          { href: "evidence.html", label: "k1163" },
          { href: "story-our-climate.html", label: "k1164" }
        ]
      }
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
      en: "k1275",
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
    ],
    outputsAfterDetail: true,
    detail: [
      { no: "01", type: "handbook", h: "k1260" },
      { no: "02", h: "k1261", p: ["k1277"] },
      {
        no: "03", h: "k1359", p: [],
        steps: ["k1360", "k1361", "k1362", "k1363", "k1364", "k1365"]
      },
      {
        no: "04", h: "k1366", p: ["k1279"],
        metrics: [
          { v: { zh: "6 步", en: "6 steps" }, label: "k1367" },
          { v: { zh: "7 张", en: "7" }, label: "k1368" },
          { v: { zh: "8 页", en: "8" }, label: "k1369" },
          { v: { zh: "2 版", en: "2" }, label: "k1370" }
        ]
      },
      { no: "05", h: "k1371", p: ["k1372"], note: "k1373" },
      { no: "06", h: "k1168", p: ["k1169"] },
      {
        no: "07", h: "k1374", p: ["k1375"], links: [
          { href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx", label: "k1182" },
          { href: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pptx", label: "k1183" },
          { href: "evidence.html", label: "k1267" }
        ]
      }
    ]
  },

  m10: {
    code: "M10",
    tag: "OPTIONAL",
    phase: "climate",
    status: "done",
    title: "k0091",
    subtitle: "k1185",
    who: "Nathalie · Sunny",
    lede: "k1186",
    handbook: {
      en: "k1280",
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
    phase: "climate",
    status: "wip",
    title: "k0097",
    subtitle: "k1194",
    who: "Dora · Ann",
    lede: "k1195",
    handbook: {
      en: "k1285",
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
