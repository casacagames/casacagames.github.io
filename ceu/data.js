// Catálogos embutidos (offline). Ascensão reta em horas, declinação em graus, magnitude aparente.
// Estrelas: nome, AR (h), Dec (°), mag.
const STARS = [
  ["Sirius",6.7525,-16.716,-1.46],["Canopus",6.3992,-52.696,-0.74],["Arcturus",14.2610,19.182,-0.05],
  ["Vega",18.6156,38.784,0.03],["Capella",5.2782,45.998,0.08],["Rigel",5.2423,-8.202,0.13],
  ["Procyon",7.6550,5.225,0.34],["Betelgeuse",5.9195,7.407,0.50],["Achernar",1.6286,-57.237,0.46],
  ["Hadar",14.0637,-60.373,0.61],["Altair",19.8464,8.868,0.77],["Acrux",12.4433,-63.099,0.76],
  ["Aldebaran",4.5987,16.509,0.85],["Antares",16.4901,-26.432,1.06],["Spica",13.4199,-11.161,1.04],
  ["Pollux",7.7553,28.026,1.14],["Fomalhaut",22.9608,-29.622,1.16],["Deneb",20.6905,45.280,1.25],
  ["Mimosa",12.7953,-59.689,1.25],["Regulus",10.1395,11.967,1.35],["Castor",7.5767,31.888,1.58],
  ["Bellatrix",5.4188,6.350,1.64],["Alnilam",5.6036,-1.202,1.69],["Alnitak",5.6793,-1.943,1.77],
  ["Mintaka",5.5336,-0.299,2.23],["Alioth",12.9005,55.960,1.77],["Dubhe",11.0621,61.751,1.79],
  ["Mirfak",3.4054,49.861,1.80],["Polaris",2.5303,89.264,1.98],["Alkaid",13.7923,49.313,1.86],
  ["Rigil Kentaurus",14.6601,-60.834,-0.27],["Denebola",11.8177,14.572,2.14],["Saiph",5.7959,-9.670,2.09],
  ["Gacrux",12.5194,-57.113,1.64],["Shaula",17.5601,-37.104,1.63],["Kaus Australis",18.4029,-34.385,1.85],
  ["Alphard",9.4598,-8.659,1.98],["Hamal",2.1196,23.462,2.00],["Algol",3.1361,40.956,2.12],
  ["Mirach",1.1622,35.621,2.06],["Alpheratz",0.1398,29.091,2.06],["Schedar",0.6751,56.537,2.23],
  ["Caph",0.1529,59.150,2.27],["Enif",21.7364,9.875,2.39],["Scheat",23.0629,28.083,2.42],
  ["Markab",23.0793,15.205,2.49],["Sadr",20.3705,40.257,2.23],["Kochab",14.8451,74.156,2.08],
  ["Megrez",12.2572,57.033,3.31],["Phecda",11.8972,53.695,2.44],["Merak",11.0307,56.382,2.37],
  ["Mizar",13.3988,54.925,2.27],["Nunki",18.9211,-26.297,2.02],["Ascella",19.0437,-29.880,2.60],
  ["Tarazed",19.7710,10.613,2.72],["Sabik",17.1729,-15.725,2.43],["Rasalhague",17.5822,12.560,2.08],
  ["Eltanin",17.9435,51.489,2.23],["Sheliak",18.3503,33.363,3.52],["Dschubba",16.0055,-22.622,2.32],
  ["Wezen",7.1399,-26.393,1.84],["Adhara",6.9771,-28.972,1.50],["Aludra",7.4017,-29.303,2.45],
  ["Naos",8.0597,-40.003,2.25],["Suhail",9.1334,-43.433,2.21],["Avior",8.3750,-59.510,1.86],
  ["Miaplacidus",9.2200,-69.717,1.68],["Menkent",14.1114,-36.370,2.06],["Zubenelgenubi",14.8479,-16.042,2.75],
  ["Zubeneschamali",15.5833,-9.383,2.61],["Unukalhai",15.7381,6.426,2.65],["Kaus Media",18.3497,-25.422,2.70],
  ["Sargas",17.6221,-42.998,1.87],["Ankaa",0.4380,-42.306,2.40],["Diphda",0.7265,-17.987,2.02],
  ["Mirzam",6.3783,-17.956,1.98],["Sheratan",1.9100,19.729,2.64],["Menkar",3.0380,4.090,2.53],
  ["Algenib",0.2206,15.184,2.83],["Alhena",6.6285,16.399,1.93],["Tejat",6.3825,22.507,2.87],
  ["Sadalsuud",21.5260,-5.571,2.91],["Sadalmelik",22.0964,-0.320,2.96],["Alderamin",21.3096,62.586,2.51],
  ["Gamma Cas",0.9451,60.717,2.47],["Ruchbah",1.4303,60.235,2.68],["Imai",12.2520,-58.749,2.80],
  ["Porrima",12.6942,-1.449,2.74],["Algieba",10.3329,19.842,2.28],["Albireo",19.5120,27.960,3.08],
  ["Fawaris",19.7498,45.131,2.87],["Alshain",19.9211,6.407,2.72],["Sulafat",18.9824,32.690,3.25],
  ["Elnath",5.4382,28.608,1.65],["Menkalinan",5.9921,44.948,1.90]
];

// Ligações de constelações (pares de nomes de estrelas acima).
const LINES = [
  ["Betelgeuse","Bellatrix"],["Bellatrix","Mintaka"],["Mintaka","Alnilam"],["Alnilam","Alnitak"],
  ["Betelgeuse","Alnitak"],["Rigel","Mintaka"],["Saiph","Alnitak"],
  ["Dubhe","Merak"],["Merak","Phecda"],["Phecda","Megrez"],["Megrez","Dubhe"],["Megrez","Alioth"],
  ["Alioth","Mizar"],["Mizar","Alkaid"],
  ["Caph","Schedar"],["Schedar","Gamma Cas"],["Gamma Cas","Ruchbah"],
  ["Acrux","Gacrux"],["Mimosa","Imai"],
  ["Dschubba","Antares"],["Antares","Sabik"],["Shaula","Sargas"],
  ["Regulus","Algieba"],["Algieba","Denebola"],
  ["Deneb","Sadr"],["Sadr","Albireo"],["Sadr","Fawaris"],
  ["Vega","Sheliak"],["Sheliak","Sulafat"],
  ["Altair","Tarazed"],["Altair","Alshain"],
  ["Kaus Media","Kaus Australis"],["Kaus Australis","Nunki"],["Nunki","Ascella"],["Ascella","Kaus Media"],
  ["Castor","Pollux"],["Castor","Tejat"],["Pollux","Alhena"],
  ["Aldebaran","Elnath"],["Capella","Menkalinan"],["Capella","Elnath"],
  ["Sirius","Mirzam"],["Mirzam","Adhara"],["Adhara","Wezen"],["Wezen","Aludra"],
  ["Rigil Kentaurus","Hadar"],["Hadar","Menkent"],
  ["Markab","Scheat"],["Scheat","Alpheratz"],["Alpheratz","Algenib"],["Algenib","Markab"],
  ["Alpheratz","Mirach"],["Mirfak","Algol"],["Zubenelgenubi","Zubeneschamali"],["Spica","Porrima"],
  ["Hamal","Sheratan"],["Sadalsuud","Sadalmelik"],["Menkar","Diphda"]
];

// Rótulos de constelações (texto, estrela-âncora).
const CONST_LABELS = [
  ["Órion","Mintaka"],["Ursa Maior","Dubhe"],["Ursa Menor","Polaris"],["Cassiopeia","Schedar"],
  ["Cruzeiro do Sul","Acrux"],["Escorpião","Antares"],["Leão","Regulus"],["Cisne","Deneb"],
  ["Lira","Vega"],["Águia","Altair"],["Sagitário","Nunki"],["Gêmeos","Castor"],["Touro","Aldebaran"],
  ["Cocheiro","Capella"],["Cão Maior","Sirius"],["Centauro","Rigil Kentaurus"],["Pégaso","Markab"],
  ["Andrômeda","Alpheratz"],["Perseu","Mirfak"],["Libra","Zubenelgenubi"],["Virgem","Spica"],
  ["Áries","Hamal"],["Aquário","Sadalmelik"]
];

// Objetos de céu profundo: nome, AR (h), Dec (°), mag.
const DSO = [
  ["M42 Nebulosa de Órion",5.588,-5.39,4.0],["M31 Andrômeda",0.712,41.27,3.4],["M45 Plêiades",3.790,24.12,1.6],
  ["M44 Presépio",8.668,19.67,3.7],["M13 Hércules",16.695,36.46,5.8],["M8 Laguna",18.063,-24.38,6.0],
  ["M20 Trífida",18.043,-23.03,6.3],["M16 Nebulosa da Águia",18.313,-13.79,6.0],["M17 Ômega",18.347,-16.18,6.0],
  ["M7 Ptolomeu",17.897,-34.79,3.3],["M6 Borboleta",17.668,-32.22,4.2],["M4",16.393,-26.53,5.6],
  ["M22",18.455,-23.90,5.1],["M33 Triângulo",1.564,30.66,5.7],["M1 Caranguejo",5.575,22.01,8.4],
  ["M27 Haltere",19.994,22.72,7.5],["M57 Anel",18.893,33.03,8.8],["M81",9.926,69.07,6.9],
  ["M82",9.931,69.68,8.4],["M51",13.498,47.20,8.4],["M104 Sombrero",12.666,-11.62,8.0],
  ["M101",14.054,54.35,7.9],["M3",13.703,28.38,6.2],["M5",15.310,2.08,5.7],
  ["M11 Pato Selvagem",18.851,-6.27,6.3],["M78",5.776,0.08,8.3],["NGC 2237 Roseta",6.53,4.95,9.0],
  ["NGC 3372 Eta Carinae",10.75,-59.87,3.0],["ω Centauri",13.447,-47.48,3.9],["47 Tucanae",0.4,-72.08,4.0],
  ["NGC 4755 Caixa de Joias",12.894,-60.33,4.2],["NGC 869 Duplo Aglomerado",2.35,57.14,4.3],
  ["NGC 7000 América do Norte",20.98,44.33,4.0],["LMC Grande Nuvem",5.39,-69.75,0.9],
  ["SMC Pequena Nuvem",0.87,-72.8,2.7]
];

// Magnitudes aproximadas dos planetas (variam; valores típicos).
const PLANET_MAG = { Mercury: 0, Venus: -4, Mars: 1, Jupiter: -2, Saturn: 0.5, Uranus: 5.8, Neptune: 7.9 };
const PLANET_PT = { Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Netuno' };

if (typeof module !== 'undefined' && module.exports) module.exports = { STARS, LINES, CONST_LABELS, DSO, PLANET_MAG, PLANET_PT };
