const mapeamentoRegioes = {
  London: {
    cidades: ["London", "Londres", "Greater London", "City of London", "Westminster", "Croydon", "Bromley", "Ealing", "Enfield", "Greenwich", "Harrow", "Hounslow", "Ilford", "Kingston upon Thames", "Romford", "Uxbridge", "Wembley", "Wimbledon"],
    prefixos: ["BR", "CR", "DA", "E", "EC", "EN", "HA", "IG", "KT", "N", "NW", "RM", "SE", "SM", "SW", "TW", "UB", "W", "WC", "WD"],
  },
  "South East": {
    cidades: ["Ashford", "Aylesbury", "Basingstoke", "Brighton", "Brighton and Hove", "Bracknell", "Canterbury", "Chichester", "Crawley", "Dartford", "Dover", "Eastbourne", "Folkestone", "Guildford", "Hastings", "High Wycombe", "Horley", "Horsham", "Maidstone", "Milton Keynes", "Oxford", "Portsmouth", "Reading", "Redhill", "Slough", "Southampton", "Tunbridge Wells", "Winchester", "Windsor", "Woking", "Worthing"],
    prefixos: ["BN", "CT", "GU", "HP", "ME", "MK", "OX", "PO", "RG", "RH", "SL", "SO", "TN"],
  },
  "South West": {
    cidades: ["Bath", "Bournemouth", "Bristol", "Cheltenham", "Exeter", "Gloucester", "Plymouth", "Poole", "Salisbury", "Swindon", "Taunton", "Torquay", "Truro", "Weston-super-Mare", "Weymouth", "Yeovil"],
    prefixos: ["BA", "BH", "BS", "DT", "EX", "GL", "PL", "SN", "SP", "TA", "TQ", "TR"],
  },
  "East of England": {
    cidades: ["Basildon", "Bedford", "Bury St Edmunds", "Cambridge", "Chelmsford", "Colchester", "Great Yarmouth", "Hemel Hempstead", "Ipswich", "King's Lynn", "Luton", "Norwich", "Peterborough", "Southend-on-Sea", "St Albans", "Stevenage", "Watford"],
    prefixos: ["AL", "CB", "CM", "CO", "IP", "LU", "NR", "PE", "SG", "SS"],
  },
  "West Midlands": {
    cidades: ["Birmingham", "Coventry", "Dudley", "Hereford", "Shrewsbury", "Stafford", "Stoke-on-Trent", "Stratford-upon-Avon", "Telford", "Walsall", "Warwick", "West Bromwich", "Wolverhampton", "Worcester"],
    prefixos: ["B", "CV", "DY", "HR", "ST", "TF", "WR", "WS", "WV"],
  },
  "East Midlands": {
    cidades: ["Chesterfield", "Corby", "Derby", "Kettering", "Leicester", "Lincoln", "Loughborough", "Mansfield", "Northampton", "Nottingham"],
    prefixos: ["DE", "LE", "LN", "NG", "NN"],
  },
  "Yorkshire and the Humber": {
    cidades: ["Barnsley", "Bradford", "Doncaster", "Halifax", "Harrogate", "Huddersfield", "Hull", "Kingston upon Hull", "Leeds", "Rotherham", "Scarborough", "Sheffield", "Wakefield", "York"],
    prefixos: ["BD", "DN", "HD", "HG", "HU", "HX", "LS", "S", "WF", "YO"],
  },
  "North West": {
    cidades: ["Birkenhead", "Blackburn", "Blackpool", "Bolton", "Burnley", "Bury", "Carlisle", "Chester", "Crewe", "Lancaster", "Liverpool", "Manchester", "Oldham", "Preston", "Rochdale", "Salford", "Southport", "St Helens", "Stockport", "Warrington", "Wigan"],
    prefixos: ["BB", "BL", "CA", "CH", "CW", "FY", "L", "LA", "M", "OL", "PR", "SK", "WA", "WN"],
  },
  "North East": {
    cidades: ["Darlington", "Durham", "Gateshead", "Hartlepool", "Middlesbrough", "Newcastle", "Newcastle upon Tyne", "North Shields", "South Shields", "Stockton-on-Tees", "Sunderland"],
    prefixos: ["DH", "DL", "NE", "SR", "TS"],
  },
};

export const regioesInglaterra = Object.keys(mapeamentoRegioes) as (keyof typeof mapeamentoRegioes)[];

export function normalizarRegiao(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/['’]/g, "").replace(/[.\s-]+/g, " ").trim();
}

const cidadesDeSurrey = [
  "Banstead", "Camberley", "Caterham", "Dorking", "Epsom", "Ewell", "Farnham",
  "Frimley", "Godalming", "Guildford", "Haslemere", "Horley", "Leatherhead",
  "Oxted", "Redhill", "Reigate", "Warlingham", "Woking",
];

const nomesRegioes: Record<(typeof regioesInglaterra)[number], string[]> = {
  London: ["Londres", "Greater London"],
  "South East": ["Sudeste", "Sudeste da Inglaterra", "South East England"],
  "South West": ["Sudoeste", "Sudoeste da Inglaterra", "South West England"],
  "East of England": ["Leste da Inglaterra"],
  "West Midlands": ["Midlands Ocidentais"],
  "East Midlands": ["Midlands Orientais"],
  "Yorkshire and the Humber": ["Yorkshire", "Yorkshire e Humber"],
  "North West": ["Noroeste", "Noroeste da Inglaterra", "North West England"],
  "North East": ["Nordeste", "Nordeste da Inglaterra", "North East England"],
};

const termosPorRegiao = new Map(regioesInglaterra.map((regiao) => [
  regiao,
  [regiao, ...nomesRegioes[regiao]].map(normalizarRegiao),
]));

export function sugerirRegioes(termo: string) {
  const filtro = normalizarRegiao(termo);
  if (!filtro) return [];
  return regioesInglaterra.filter((regiao) =>
    regiao.toLowerCase() !== filtro &&
    termosPorRegiao.get(regiao)?.some((nome) => nome.includes(filtro)),
  );
}

const regiaoPorCidade = new Map(regioesInglaterra.flatMap((regiao) =>
  mapeamentoRegioes[regiao].cidades.map((cidade) => [normalizarRegiao(cidade), regiao] as const),
));

for (const cidade of cidadesDeSurrey) {
  regiaoPorCidade.set(normalizarRegiao(cidade), "South East");
}

const localidadesDeSurrey = new Set(cidadesDeSurrey.map(normalizarRegiao));

type LocalizacaoAnuncio = {
  cidade?: string | null;
  prefixo_postcode?: string | null;
  zona_publica?: string | null;
};

export function identificarRegiao(anuncio: LocalizacaoAnuncio) {
  const cidade = normalizarRegiao(anuncio.cidade?.split(",", 1)[0] ?? "");
  const regiao = regiaoPorCidade.get(cidade);
  if (regiao) return regiao;

  // O catálogo já possui o prefixo para localidades ausentes do mapa.
  const prefixo = anuncio.prefixo_postcode?.trim().toUpperCase();
  const regiaoPorPrefixo = regioesInglaterra.find((nome) =>
    prefixo && mapeamentoRegioes[nome].prefixos.includes(prefixo),
  );
  const zona = normalizarRegiao(anuncio.zona_publica ?? "");
  return regiaoPorPrefixo ?? regioesInglaterra.find((nome) =>
    termosPorRegiao.get(nome)?.includes(zona),
  );
}

export function correspondeRegiao(termo: string, anuncio: LocalizacaoAnuncio) {
  const filtro = normalizarRegiao(termo);
  if (!filtro) return true;

  const regiao = identificarRegiao(anuncio);
  const regiaoPesquisada = regioesInglaterra.find((nome) =>
    termosPorRegiao.get(nome)?.includes(filtro),
  );
  if (regiaoPesquisada) return regiao === regiaoPesquisada;

  const cidade = normalizarRegiao(anuncio.cidade ?? "");
  const localidade = normalizarRegiao(anuncio.cidade?.split(",", 1)[0] ?? "");
  const zona = normalizarRegiao(anuncio.zona_publica ?? "");
  const prefixo = normalizarRegiao(anuncio.prefixo_postcode ?? "");

  return cidade.includes(filtro) ||
    zona.includes(filtro) ||
    prefixo === filtro ||
    (localidadesDeSurrey.has(localidade) && "surrey".includes(filtro)) ||
    Boolean(regiao && termosPorRegiao.get(regiao)?.some((nome) => nome.includes(filtro)));
}
