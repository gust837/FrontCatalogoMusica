export interface HistoriaMusica {
  id: string;
  categoria: string;
  titulo: string;
  resumo: string;
  ano: string;
  genero: string;
}

const LOTE_STORAGE_KEY = 'acervo_lote_historias_login';
const TAMANHO_LOTE = 4;

const TODAS_HISTORIAS: HistoriaMusica[] = [
  {
    id: 'bohemian-rhapsody',
    categoria: 'Bastidores de Estúdio',
    titulo: '180 vozes em uma única fita analógica',
    resumo:
      'Em "Bohemian Rhapsody", o Queen gravou tantas camadas vocais sobre a mesma fita magnética que ela ficou quase transparente de tanto passar pelos cabeçotes do estúdio.',
    ano: '1975',
    genero: 'Rock',
  },
  {
    id: 'billie-jean-demo',
    categoria: 'Curiosidade Histórica',
    titulo: 'O baixo de "Billie Jean" nasceu no trânsito',
    resumo:
      'Michael Jackson imaginou a linha de baixo e a melodia enquanto dirigia na Califórnia — tão absorvido na música que nem percebeu o carro começando a pegar fogo até um motociclista avisar.',
    ano: '1982',
    genero: 'Pop',
  },
  {
    id: 'diario-de-um-detento',
    categoria: 'Memória Brasileira',
    titulo: 'Versos escritos de dentro do Carandiru',
    resumo:
      'A letra de "Diário de um Detento", dos Racionais MC’s, partiu de anotações reais feitas pelo ex-detento Jocenir dentro do pavilhão 9, transformando um relato cru em obra-prima do rap nacional.',
    ano: '1997',
    genero: 'Hip Hop',
  },
  {
    id: 'clube-da-esquina',
    categoria: 'Encontro Lendário',
    titulo: 'Um álbum nascido numa esquina de BH',
    resumo:
      'Milton Nascimento e Lô Borges compuseram grande parte de "Clube da Esquina" em uma casa de praia em Mar Azul (RJ), misturando Beatles, jazz, música mineira e folclore sul-americano.',
    ano: '1972',
    genero: 'MPB',
  },
  {
    id: 'smells-like-teen-spirit',
    categoria: 'Origem do Título',
    titulo: 'Um piche na parede virou hino de geração',
    resumo:
      'Kathleen Hanna escreveu "Kurt smells like Teen Spirit" na parede de Kurt Cobain referindo-se a um desodorante — ele achou que era um slogan revolucionário e batizou o maior hit do Nirvana.',
    ano: '1991',
    genero: 'Rock',
  },
  {
    id: 'construction-chico',
    categoria: 'Engenharia Poética',
    titulo: 'Todos os versos terminam em proparoxítonas',
    resumo:
      'Em "Construção", Chico Buarque estruturou cada verso em dodecassílabos terminados em palavras proparoxítonas e embaralhou os finais nas estrofes seguintes, criando um efeito cinematográfico único.',
    ano: '1971',
    genero: 'MPB',
  },
  {
    id: 'daft-punk-discovery',
    categoria: 'Produção Musical',
    titulo: 'Samples escondidos à vista de todos',
    resumo:
      'Em "Discovery", o Daft Punk transformou pequenos trechos de funk e disco dos anos 70 em loops irreconhecíveis, moldando a estética da música eletrônica moderna.',
    ano: '2001',
    genero: 'Eletrônica',
  },
  {
    id: 'purple-rain-ao-vivo',
    categoria: 'Gravação Ao Vivo',
    titulo: 'Gravada ao vivo em um clube lotado',
    resumo:
      'A versão oficial de "Purple Rain", de Prince, não foi gravada em estúdio fechado: veio de uma apresentação beneficente no clube First Avenue em Minneapolis, com o público ao fundo.',
    ano: '1984',
    genero: 'Pop / Rock',
  },
  {
    id: 'evidencias-classico',
    categoria: 'Clássico Brasileiro',
    titulo: 'A música que une qualquer karaokê do Brasil',
    resumo:
      'Antes de explodir na voz de Chitãozinho & Xororó em 1990, "Evidências" foi gravada originalmente por Leonardo Sullivan em 1989 — e se tornou o maior coro coletivo da música brasileira.',
    ano: '1990',
    genero: 'Sertanejo',
  },
  {
    id: 'dark-side-of-the-moon',
    categoria: 'Experimento Sonoro',
    titulo: 'Cartões de perguntas gravados nos corredores',
    resumo:
      'As falas misteriosas em "The Dark Side of the Moon", do Pink Floyd, foram gravadas entrevistando funcionários e roadies do estúdio Abbey Road com cartões sobre medo, dinheiro e loucura.',
    ano: '1973',
    genero: 'Rock',
  },
  {
    id: 'blinding-lights',
    categoria: 'Sintetizadores',
    titulo: 'O retorno triunfal do synth-pop dos anos 80',
    resumo:
      'Com baterias eletrônicas pulsantes e sintetizadores inspirados em a-ha e Depeche Mode, "Blinding Lights" do The Weeknd quebrou o recorde histórico de permanência na Billboard Hot 100.',
    ano: '2019',
    genero: 'Pop',
  },
  {
    id: 'garota-de-ipanema',
    categoria: 'Patrimônio Musical',
    titulo: 'Composta observando a rotina de Ipanema',
    resumo:
      'Tom Jobim e Vinicius de Moraes criaram "Garota de Ipanema" inspirados nas caminhadas diárias de Helô Pinheiro passando em frente ao Bar Veloso — tornando a Bossa Nova mundial.',
    ano: '1962',
    genero: 'MPB / Bossa Nova',
  },
];

function lerIndiceLote(): number {
  try {
    const salvo = Number(localStorage.getItem(LOTE_STORAGE_KEY));
    return Number.isFinite(salvo) && salvo >= 0 ? Math.floor(salvo) : 0;
  } catch {
    return 0;
  }
}

export function obterLoteHistoriasAtual(): HistoriaMusica[] {
  const totalLotes = Math.max(1, Math.ceil(TODAS_HISTORIAS.length / TAMANHO_LOTE));
  const loteAtual = lerIndiceLote() % totalLotes;
  const inicio = loteAtual * TAMANHO_LOTE;
  const lote = TODAS_HISTORIAS.slice(inicio, inicio + TAMANHO_LOTE);
  return lote.length > 0 ? lote : TODAS_HISTORIAS.slice(0, TAMANHO_LOTE);
}

export function avancarLoteHistoriasPosLogin(): void {
  const totalLotes = Math.max(1, Math.ceil(TODAS_HISTORIAS.length / TAMANHO_LOTE));
  const proximo = (lerIndiceLote() + 1) % totalLotes;
  try {
    localStorage.setItem(LOTE_STORAGE_KEY, String(proximo));
  } catch {
    // Ignora falhas de storage
  }
}
