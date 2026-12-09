window.Viajar = window.Viajar || {};

Viajar.regionArt = {
  "litoral": { inside: "no Litoral", from: "do Litoral", landmark: { image: "church", x: 86.4, y: 71.4, width: 10.4 }, mix: { waves: 1.2 } },
  "curitiba": { inside: "em Curitiba e região", from: "de Curitiba e região", landmark: { image: "greenhouse", x: 77.4, y: 71, width: 12 }, mix: { cafe: 1 } },
  "campos-gerais": { inside: "nos Campos Gerais", from: "dos Campos Gerais", landmark: { image: "stones", x: 66.4, y: 59, width: 12.5 }, mix: { mountain: 1.1 } },
  "norte-pioneiro": { inside: "no Norte Pioneiro", from: "do Norte Pioneiro", landmark: { image: "sunset", x: 64.6, y: 31.5, width: 8.6 }, mix: { forest: .8, waves: .35 } },
  "norte": { inside: "no Norte", from: "do Norte", landmark: { image: "farm", x: 46.6, y: 34.5, width: 12 }, mix: { grove: .9, forest: .5 } },
  "noroeste": { inside: "no Noroeste", from: "do Noroeste", landmark: { image: "shore", x: 25.4, y: 28.4, width: 8.8 }, mix: { waves: .9, grove: .4 } },
  "centro-ocidental": { inside: "no Centro-Ocidental", from: "do Centro-Ocidental", landmark: { image: "pot", x: 32.8, y: 47.6, width: 8 }, mix: { campfire: .9 } },
  "oeste": { inside: "no Oeste", from: "do Oeste", landmark: { image: "falls", x: 16, y: 62, width: 10 }, mix: { ambience: 1.5 } },
  "sudoeste": { inside: "no Sudoeste", from: "do Sudoeste", landmark: { image: "chalet", x: 24.6, y: 80, width: 11 }, mix: { campfire: .5, forest: .6 } },
  "centro-sul": { inside: "no Centro-Sul", from: "do Centro-Sul", landmark: { image: "araucaria", x: 41, y: 73, width: 12 }, mix: { grove: 1, forest: .4 } },
  "sudeste": { inside: "no Sudeste", from: "do Sudeste", landmark: { image: "cascade", x: 55.6, y: 75.6, width: 8.6 }, mix: { ambience: .7, forest: .7 } }
};

Viajar.seasonArt = {
  summer: { mix: { waves: 1.2 } },
  autumn: { mix: { grove: 1.2 } },
  winter: { mix: { campfire: 1.2, mountain: .4 } },
  spring: { mix: { forest: 1.4 } }
};

Viajar.categoryArt = {
  "hotel": { plural: "Hotéis", icon: "hotel", ratio: "24 24", tone: "clay" },
  "pousada": { plural: "Pousadas", icon: "inn", ratio: "24 24", tone: "forest" },
  "chale": { plural: "Chalés", icon: "chalet", ratio: "24 24", tone: "clay" },
  "resort": { plural: "Resorts", icon: "resort", ratio: "24 24", tone: "forest" },
  "casa-de-temporada": { plural: "Casas de temporada", short: "Casas", icon: "key", ratio: "24 24", tone: "clay" },
  "aventura": { plural: "Aventura", icon: "bike", ratio: "32 24", tone: "forest", sound: "adventure" },
  "gastronomia": { plural: "Gastronomia", icon: "cutlery", ratio: "24 24", tone: "clay", sound: "food" },
  "natureza": { plural: "Natureza", icon: "tree", ratio: "40 32", tone: "forest", sound: "nature" },
  "passeios": { plural: "Passeios", icon: "camera", ratio: "24 24", tone: "clay", sound: "tours" },
  "cultura": { plural: "Cultura", icon: "museum", ratio: "24 24", tone: "clay", sound: "culture" },
  "cachoeiras": { plural: "Cachoeiras", icon: "waterfall", ratio: "40 32", tone: "forest", sound: "waterfalls" }
};

Viajar.loyaltyRules = {
  centsPerPoint: 1000,
  tiers: [
    { id: "semente", label: "Semente", points: 0, text: "O nível de quem conclui a primeira viagem." },
    { id: "pinhao", label: "Pinhão", points: 500, text: "Pinhões acumulados viram cupons de desconto." },
    { id: "araucaria", label: "Araucária", points: 1500, text: "O nível mais alto do programa." }
  ]
};
