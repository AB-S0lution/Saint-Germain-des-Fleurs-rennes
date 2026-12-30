// Données d'exemple : la vie d'un bouquet en vase, jour par jour. Conseils de métier courants.
export interface JourVase { soin: string; oubli: string }
export const joursVase: JourVase[] = [
  { soin: 'Recoupez les tiges en biais, retirez les feuilles qui trempent, remplissez aux deux tiers.', oubli: 'Posé tel quel dans l’eau du robinet, sans recoupe. Tout semble aller bien.' },
  { soin: 'Les boutons s’ouvrent. Éloignez le vase du radiateur et de la corbeille de fruits.', oubli: 'Les boutons s’ouvrent aussi, mais les feuilles du bas commencent à troubler l’eau.' },
  { soin: 'Première eau neuve. Rincez le vase, recoupez un centimètre.', oubli: 'L’eau est trouble. Les tiges boivent moins, les têtes penchent un peu.' },
  { soin: 'Le bouquet est à son plus beau. Rien à faire, regardez-le.', oubli: 'Les premières têtes se couchent, un pétale tombe.' },
  { soin: 'Deuxième eau neuve. Retirez la fleur la plus avancée si elle se fatigue.', oubli: 'Le niveau d’eau est passé sous la moitié des tiges.' },
  { soin: 'Les corolles sont grandes ouvertes, presque trop. C’est normal.', oubli: 'Les pétales tombent au moindre passage.' },
  { soin: 'Troisième eau neuve. Raccourcissez franchement et passez à un vase plus petit.', oubli: 'Il ne reste que les feuillages les plus solides.' },
  { soin: 'Gardez ce qui sèche bien : gypsophile, eucalyptus, capsules. Le reste va au compost.', oubli: 'Direction le compost. La prochaine fois, une eau neuve tous les deux jours.' },
]
