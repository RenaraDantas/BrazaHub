export const TODAS_AS_AREAS = "Todas as áreas de atuação";

const areasDeAtuacao = [
  "Advogado",
  "Artesanato",
  "Assistência Técnica",
  "BabySiter",
  "Aulas Privadas",
  "Beleza e Estética",
  "Encanador",
  "Carpintaria",
  "Chaveiro",
  "Confeitaria",
  "Costura",
  "Cozinheiro",
  "Cuidado de Animais",
  "Dentista",
  "Eletricista",
  "Entregas",
  "Faz tudo",
  "Fotografia",
  "Jardinagem",
  "Limpeza",
  "Mercado/Cafés",
  "Montagem de Móveis",
  "Mudanças",
  "Organização de Eventos",
  "Pedreiro",
  "Pintura",
  "Programação",
  "Outros",
].sort((a, b) => a.localeCompare(b, "pt"));

export const opcoesDeArea = [TODAS_AS_AREAS, ...areasDeAtuacao];

const mapeamentoRegioesUK: Record<string, string[]> = {
  "London": ["BR", "CR", "DA", "E", "EC", "EN", "HA", "IG", "KT", "N", "NW", "RM", "SE", "SM", "SW", "TW", "UB", "W", "WC", "WD"],
  "South East": ["BN", "CT", "GU", "HP", "LU", "ME", "MK", "OX", "PO", "RG", "RH", "SL", "SO", "TN"],
  "South West": ["BA", "BH", "BS", "DT", "EX", "GL", "PL", "SN", "SP", "TA", "TQ", "TR"],
  "East of England": ["AL", "CB", "CM", "CO", "IP", "NR", "PE", "SG", "SS"],
  "West Midlands": ["B", "CV", "DY", "HR", "ST", "TF", "WR", "WS", "WV"],
  "East Midlands": ["DE", "LE", "LN", "NG", "NN"],
  "Yorkshire and the Humber": ["BD", "DN", "HD", "HG", "HU", "HX", "LS", "S", "WF", "YO"],
  "North West": ["BB", "BL", "CA", "CH", "CW", "FY", "L", "LA", "M", "OL", "PR", "SK", "WA", "WN"],
  "North East": ["DH", "DL", "NE", "SR", "TS"]
};

export const regioesDaInglaterra = Object.keys(mapeamentoRegioesUK);

export type FiltrosCatalogo = { area: string; regiao: string };

export interface PrestadorPublico {
  id: string;
  nome_empresa: string | null;
  area_atuacao: string | null;
  cidade: string | null;
  zona_publica: string | null;
  prefixo_postcode: string | null;
  logo_url: string | null;
  sobre_mim: string | null;
  tipo_atendimento: string | null;
}

function normalizar(valor: string | null) {
  return (valor ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function filtrarPrestadores(prestadores: PrestadorPublico[], filtros: FiltrosCatalogo) {
  const area = normalizar(filtros.area);
  const regiao = normalizar(filtros.regiao);
  const chave = regioesDaInglaterra.find((nome) => normalizar(nome) === regiao);
  const prefixos = chave ? mapeamentoRegioesUK[chave] : undefined;

  return prestadores.filter((item) => {
    const areaAnunciada = normalizar(item.area_atuacao);
    const correspondeArea = !area || areaAnunciada === area ||
      (area === "explicacoes" && areaAnunciada === "aulas privadas");

    if (!correspondeArea || !regiao) return correspondeArea;

    if (prefixos) {
      const prefixo = item.prefixo_postcode?.trim().toUpperCase() ?? "";
      return prefixos.includes(prefixo);
    }

    return normalizar(item.cidade).includes(regiao) ||
      normalizar(item.zona_publica).includes(regiao) ||
      normalizar(item.prefixo_postcode) === regiao;
  });
}
