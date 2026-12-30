// Données d'exemple : recettes toutes prêtes du composeur, et petits mots pour la carte.
export interface Recette { id: string; nom: string; idee: string; tiges: [string, number][] }

export const recettes: Recette[] = [
  { id: 'hiver-blanc', nom: 'Blanc d’hiver', idee: 'Clair, un peu sauvage', tiges: [['ellebore', 5], ['eucalyptus', 3], ['noisetier', 2]] },
  { id: 'veillee', nom: 'La veillée', idee: 'Rouge, vert, orange', tiges: [['houx', 3], ['physalis', 2], ['cotoneaster', 2], ['ellebore', 3]] },
  { id: 'sous-la-neige', nom: 'Sous la neige', idee: 'Tout petit', tiges: [['ellebore', 3], ['houx', 1], ['eucalyptus', 2]] },
  { id: 'premiers-jours', nom: 'Premiers jours', idee: 'Violet et vert d’eau', tiges: [['anemone', 6], ['ellebore', 2], ['eucalyptus', 2]] },
  { id: 'giboulees', nom: 'Giboulées', idee: 'Tonique', tiges: [['renoncule', 5], ['anemone', 4], ['muscari', 4]] },
  { id: 'plate-bande', nom: 'La plate-bande', idee: 'Franc, coloré', tiges: [['tulipe', 6], ['renoncule', 4], ['fougere', 2]] },
  { id: 'fete-des-meres', nom: 'Un dimanche de mai', idee: 'Rose et poudré', tiges: [['pivoine', 5], ['iris', 2], ['fougere', 2]] },
  { id: 'debut-juin', nom: 'Début juin', idee: 'Rond et parfumé', tiges: [['rose-jardin', 4], ['pivoine', 3], ['ammi', 2], ['lavande', 3]] },
  { id: 'bord-de-mer', nom: 'Bord de mer', idee: 'Bleu et blanc', tiges: [['hortensia', 3], ['ammi', 3], ['agapanthe', 2], ['eucalyptus', 2]] },
  { id: 'plein-aout', nom: 'Plein août', idee: 'Jaune, généreux', tiges: [['tournesol', 3], ['zinnia', 4], ['rudbeckia', 3], ['cosmos', 2]] },
  { id: 'vendanges', nom: 'Les vendanges', idee: 'Lie-de-vin', tiges: [['dahlia', 5], ['amarante', 3], ['cosmos', 3]] },
  { id: 'feu-de-bois', nom: 'Feu de bois', idee: 'Cuivre et or', tiges: [['chrysantheme', 5], ['physalis', 3], ['sedum', 2]] },
]

export const petitsMots = [
  'Joyeux anniversaire, et beaucoup de lumière pour cette nouvelle année.',
  'Merci pour tout. Ces fleurs le diront mieux que moi.',
  'Bienvenue au monde, petit être.',
  'Sans raison, juste parce que je pense à toi.',
  'Bonne fête, maman.',
  'Bon courage. Je suis là.',
]

export const PAPIERS = [
  { id: 'kraft', nom: 'Kraft', c: '#C9A27E' },
  { id: 'ivoire', nom: 'Ivoire', c: '#E9DFCB' },
  { id: 'sauge', nom: 'Sauge', c: '#9AA68A' },
  { id: 'ardoise', nom: 'Ardoise', c: '#5F6B75' },
  { id: 'rose', nom: 'Vieux rose', c: '#CFA2A0' },
] as const
export const LIENS = [
  { id: 'raphia', nom: 'Raphia', c: '#D9C08F' },
  { id: 'lin', nom: 'Lin', c: '#EFE6D3' },
  { id: 'brique', nom: 'Brique', c: '#B0421C' },
  { id: 'nuit', nom: 'Bleu nuit', c: '#3E4F86' },
] as const
