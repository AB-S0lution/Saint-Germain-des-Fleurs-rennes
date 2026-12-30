// Données d'exemple : fiches des fleurs. Noms latins et conseils : botanique et métier courants,
// à relire par la boutique. Rien ici ne décrit un stock ou une culture réelle de la ferme.
export interface Fiche {
  latin: string
  hauteur: string
  /** 0 : sans parfum, 3 : très parfumée */
  parfum: 0 | 1 | 2 | 3
  langage: string
  geste: string
  /** fleurs qui vont bien avec */
  amies: string[]
}

const f = (latin: string, hauteur: string, parfum: Fiche['parfum'], langage: string, geste: string, amies: string[]): Fiche => ({ latin, hauteur, parfum, langage, geste, amies })

export const fiches: Record<string, Fiche> = {
  ellebore: f('Helleborus × hybridus', '30 à 45 cm', 0, 'La sérénité au cœur de l’hiver', 'Incisez la tige sur deux centimètres, puis laissez-la boire une nuit au frais.', ['eucalyptus', 'noisetier', 'anemone']),
  'perce-neige': f('Galanthus nivalis', '10 à 15 cm', 1, 'L’espoir', 'Un petit verre et très peu d’eau suffisent. Gardez-les loin du radiateur.', ['lierre', 'ellebore']),
  noisetier: f('Corylus avellana', '60 à 120 cm', 0, 'La réconciliation', 'Fendez le bas des branches en croix : elles boivent mieux.', ['ellebore', 'narcisse', 'anemone']),
  anemone: f('Anemone coronaria', '25 à 40 cm', 0, 'L’attente', 'Peu d’eau dans le vase, changée souvent. Elles s’ouvrent le jour et se ferment la nuit.', ['renoncule', 'muscari', 'eucalyptus']),
  narcisse: f('Narcissus pseudonarcissus', '30 à 40 cm', 2, 'Le renouveau', 'Laissez-les dégorger seuls une nuit avant de les mélanger à d’autres fleurs.', ['noisetier', 'muscari', 'tulipe']),
  jacinthe: f('Hyacinthus orientalis', '20 à 30 cm', 3, 'La bienveillance', 'Ne recoupez pas trop court : la base de la tige retient l’eau.', ['muscari', 'narcisse']),
  muscari: f('Muscari armeniacum', '15 à 20 cm', 1, 'La tendresse discrète', 'En petite botte serrée, dans un verre à liqueur.', ['anemone', 'narcisse', 'jacinthe']),
  tulipe: f('Tulipa gesneriana', '35 à 55 cm', 0, 'La déclaration', 'Enveloppez-les une heure dans du papier, pieds dans l’eau : elles se redressent.', ['renoncule', 'myosotis', 'narcisse']),
  renoncule: f('Ranunculus asiaticus', '30 à 45 cm', 0, 'Le charme', 'Tige creuse et fragile : tenez-la près de la fleur et mettez peu d’eau.', ['anemone', 'tulipe', 'myosotis']),
  fritillaire: f('Fritillaria meleagris', '20 à 30 cm', 0, 'La singularité', 'À regarder de près, dans un vase étroit posé à hauteur des yeux.', ['narcisse', 'myosotis']),
  myosotis: f('Myosotis sylvatica', '15 à 25 cm', 0, 'Ne m’oubliez pas', 'Changez l’eau chaque jour : les tiges fines s’abîment vite.', ['tulipe', 'renoncule', 'pivoine']),
  lilas: f('Syringa vulgaris', '50 à 90 cm', 3, 'Les premiers émois', 'Retirez presque toutes les feuilles et fendez le bois au pied.', ['tulipe', 'iris', 'pivoine']),
  pivoine: f('Paeonia lactiflora', '45 à 60 cm', 2, 'La sincérité', 'Achetez-la en bouton souple. Une eau tiède l’aide à s’ouvrir.', ['ammi', 'myosotis', 'fougere']),
  iris: f('Iris germanica', '50 à 80 cm', 2, 'Le bon message', 'Retirez la fleur fanée : le bouton suivant prend sa place.', ['pivoine', 'fougere', 'lilas']),
  'pied-alouette': f('Consolida ajacis', '60 à 90 cm', 0, 'La légèreté', 'Ôtez les fleurons du bas à mesure qu’ils passent.', ['rose-jardin', 'ammi', 'nigelle']),
  digitale: f('Digitalis purpurea', '70 à 110 cm', 0, 'Le secret', 'Plante toxique : lavez-vous les mains après l’avoir touchée.', ['pivoine', 'fougere', 'nigelle']),
  nigelle: f('Nigella damascena', '35 à 50 cm', 0, 'Le lien', 'Gardez les capsules : elles sèchent toutes seules dans le vase vide.', ['ammi', 'lavande', 'cosmos']),
  ammi: f('Ammi majus', '70 à 110 cm', 0, 'La délicatesse', 'Sa sève peut irriter la peau : coupez les tiges avec des gants.', ['dahlia', 'pivoine', 'cosmos']),
  'rose-jardin': f('Rosa × centifolia', '40 à 60 cm', 3, 'L’affection', 'Recoupez en biais tous les deux jours et retirez les pétales de garde.', ['pied-alouette', 'phlox', 'lavande']),
  gypsophile: f('Gypsophila paniculata', '50 à 80 cm', 0, 'La pureté', 'Laissez le vase se vider : elle sèche debout sans rien perdre.', ['rose-jardin', 'agapanthe', 'nigelle']),
  lavande: f('Lavandula angustifolia', '30 à 45 cm', 3, 'Le calme', 'Pour la sécher, suspendez-la tête en bas dès l’ouverture des premières fleurs.', ['rose-jardin', 'nigelle', 'hortensia']),
  hortensia: f('Hydrangea macrophylla', '40 à 70 cm', 0, 'La gratitude', 'S’il fane, plongez la tête entière dans l’eau fraîche une demi-heure.', ['eucalyptus', 'nigelle', 'agapanthe']),
  dahlia: f('Dahlia × hortensis', '50 à 80 cm', 0, 'La reconnaissance', 'Trempez le bout des tiges une minute dans l’eau très chaude avant le vase.', ['cosmos', 'ammi', 'amarante']),
  cosmos: f('Cosmos bipinnatus', '60 à 90 cm', 0, 'L’harmonie', 'Coupez-les juste avant l’ouverture complète : ils tiennent deux jours de plus.', ['dahlia', 'ammi', 'zinnia']),
  zinnia: f('Zinnia elegans', '45 à 70 cm', 0, 'L’amitié fidèle', 'Secouez la tige : si elle ploie sous la fleur, elle a été coupée trop tôt.', ['cosmos', 'rudbeckia', 'dahlia']),
  tournesol: f('Helianthus annuus', '70 à 120 cm', 0, 'La loyauté', 'Il boit beaucoup : vérifiez le niveau d’eau matin et soir.', ['rudbeckia', 'zinnia', 'amarante']),
  phlox: f('Phlox paniculata', '60 à 80 cm', 2, 'L’accord', 'Pincez les fleurs passées, la grappe se renouvelle.', ['rose-jardin', 'cosmos', 'fougere']),
  agapanthe: f('Agapanthus praecox', '60 à 90 cm', 0, 'Le courrier d’amour', 'Un vase haut et lourd : la tête pèse plus qu’elle n’en a l’air.', ['hortensia', 'gypsophile', 'ammi']),
  souci: f('Calendula officinalis', '30 à 45 cm', 1, 'La constance', 'Les pétales frais se glissent aussi dans une salade s’ils n’ont pas été traités.', ['cosmos', 'nigelle', 'zinnia']),
  rudbeckia: f('Rudbeckia hirta', '50 à 70 cm', 0, 'L’encouragement', 'Quand les pétales tombent, gardez les cœurs bruns pour un bouquet sec.', ['tournesol', 'aster', 'zinnia']),
  amarante: f('Amaranthus caudatus', '70 à 110 cm', 0, 'Ce qui ne fane pas', 'Laissez les chatons retomber sur le bord du vase, sans les tasser.', ['dahlia', 'tournesol', 'cotoneaster']),
  aster: f('Symphyotrichum novi-belgii', '50 à 80 cm', 0, 'La patience', 'Retirez les feuilles basses, elles troublent l’eau en une journée.', ['rudbeckia', 'sedum', 'physalis']),
  chrysantheme: f('Chrysanthemum × morifolium', '50 à 70 cm', 1, 'La longévité', 'Cassez la tige à la main au lieu de la couper : elle boit davantage.', ['lierre', 'sedum', 'physalis']),
  sedum: f('Hylotelephium spectabile', '35 à 50 cm', 0, 'La tranquillité', 'Presque pas d’eau : c’est une plante grasse.', ['dahlia', 'aster', 'chrysantheme']),
  physalis: f('Alkekengi officinarum', '50 à 70 cm', 0, 'La lumière gardée', 'Retirez les feuilles et laissez sécher : les lanternes gardent leur orange.', ['houx', 'cotoneaster', 'chrysantheme']),
  cotoneaster: f('Cotoneaster lacteus', '50 à 90 cm', 0, 'L’abondance', 'Fendez le bois et rafraîchissez la coupe chaque semaine.', ['houx', 'amarante', 'dahlia']),
  eucalyptus: f('Eucalyptus cinerea', '50 à 80 cm', 2, 'La protection', 'Il sèche sur place et garde son odeur : ne le jetez pas avec le bouquet.', ['ellebore', 'hortensia', 'anemone']),
  fougere: f('Dryopteris filix-mas', '40 à 70 cm', 0, 'La confiance', 'Baignez la fronde entière dix minutes avant de l’arranger.', ['pivoine', 'phlox', 'iris']),
  lierre: f('Hedera helix', '30 à 60 cm', 1, 'L’attachement', 'Rincez les feuilles à l’eau claire pour leur rendre leur brillant.', ['chrysantheme', 'houx', 'perce-neige']),
  houx: f('Ilex aquifolium', '40 à 70 cm', 0, 'La prévoyance', 'Sans eau, il tient trois semaines dehors et une seule près d’un radiateur.', ['cotoneaster', 'physalis', 'ellebore']),
}

export const PARFUM = ['Sans parfum', 'Parfum discret', 'Parfumée', 'Très parfumée'] as const
