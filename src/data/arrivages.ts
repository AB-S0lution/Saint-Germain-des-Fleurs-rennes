// Données d'exemple : l'ardoise des arrivages. Fictif, mois par mois. Aucun stock réel n'est annoncé.
export type Etat = 'en baies' | 'fleurs séchées' | 'en bouton' | 'juste ouverte' | 'pleine fleur' | 'dernières tiges' | 'feuillage'
export interface Arrivage { fleur: string; etat: Etat; seaux: number; jour: string }

const a = (fleur: string, etat: Etat, seaux: number, jour: string): Arrivage => ({ fleur, etat, seaux, jour })

export const arrivages: Record<number, Arrivage[]> = {
  1: [a('ellebore', 'pleine fleur', 4, 'mardi'), a('perce-neige', 'en bouton', 2, 'jeudi'), a('hortensia', 'fleurs séchées', 3, 'mardi'), a('lavande', 'fleurs séchées', 3, 'mercredi'), a('gypsophile', 'fleurs séchées', 2, 'vendredi')],
  2: [a('anemone', 'en bouton', 3, 'mardi'), a('ellebore', 'pleine fleur', 4, 'mardi'), a('narcisse', 'en bouton', 3, 'jeudi'), a('perce-neige', 'dernières tiges', 1, 'jeudi'), a('hortensia', 'fleurs séchées', 2, 'vendredi')],
  3: [a('renoncule', 'en bouton', 3, 'mardi'), a('anemone', 'pleine fleur', 5, 'mardi'), a('jacinthe', 'juste ouverte', 2, 'jeudi'), a('narcisse', 'pleine fleur', 4, 'jeudi'), a('muscari', 'juste ouverte', 2, 'vendredi')],
  4: [a('tulipe', 'juste ouverte', 5, 'mardi'), a('renoncule', 'pleine fleur', 5, 'mardi'), a('lilas', 'en bouton', 2, 'jeudi'), a('fritillaire', 'juste ouverte', 1, 'jeudi'), a('myosotis', 'pleine fleur', 2, 'vendredi')],
  5: [a('pivoine', 'en bouton', 5, 'mardi'), a('iris', 'juste ouverte', 3, 'mardi'), a('lilas', 'pleine fleur', 2, 'mercredi'), a('renoncule', 'dernières tiges', 2, 'jeudi'), a('myosotis', 'pleine fleur', 2, 'vendredi')],
  6: [a('pivoine', 'pleine fleur', 4, 'mardi'), a('digitale', 'juste ouverte', 2, 'mardi'), a('nigelle', 'pleine fleur', 3, 'mercredi'), a('pied-alouette', 'juste ouverte', 3, 'jeudi'), a('rose-jardin', 'en bouton', 4, 'vendredi')],
  7: [a('hortensia', 'juste ouverte', 4, 'mardi'), a('cosmos', 'pleine fleur', 5, 'mardi'), a('agapanthe', 'juste ouverte', 2, 'mercredi'), a('lavande', 'pleine fleur', 4, 'jeudi'), a('tournesol', 'en bouton', 3, 'vendredi')],
  8: [a('zinnia', 'pleine fleur', 5, 'mardi'), a('tournesol', 'pleine fleur', 5, 'mardi'), a('hortensia', 'pleine fleur', 5, 'mercredi'), a('phlox', 'dernières tiges', 1, 'jeudi'), a('dahlia', 'juste ouverte', 3, 'vendredi')],
  9: [a('dahlia', 'pleine fleur', 5, 'mardi'), a('cosmos', 'pleine fleur', 4, 'mardi'), a('amarante', 'pleine fleur', 2, 'mercredi'), a('aster', 'en bouton', 3, 'jeudi'), a('hortensia', 'pleine fleur', 4, 'vendredi')],
  10: [a('dahlia', 'dernières tiges', 3, 'mardi'), a('chrysantheme', 'en bouton', 4, 'mardi'), a('sedum', 'pleine fleur', 2, 'mercredi'), a('hortensia', 'dernières tiges', 3, 'jeudi'), a('aster', 'pleine fleur', 3, 'vendredi')],
  11: [a('chrysantheme', 'pleine fleur', 5, 'mardi'), a('sedum', 'dernières tiges', 2, 'mardi'), a('hortensia', 'fleurs séchées', 4, 'mercredi'), a('rose-jardin', 'fleurs séchées', 2, 'jeudi'), a('gypsophile', 'fleurs séchées', 3, 'vendredi')],
  12: [a('ellebore', 'juste ouverte', 5, 'mardi'), a('hortensia', 'fleurs séchées', 4, 'mardi'), a('gypsophile', 'fleurs séchées', 3, 'mercredi'), a('rose-jardin', 'fleurs séchées', 2, 'jeudi'), a('houx', 'en baies', 2, 'vendredi')],
}
