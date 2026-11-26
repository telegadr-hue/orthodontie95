'use strict';
/**
 * v12 — chaque mention d'Invisalign est accompagnée d'Angel Aligner (fournisseur d'aligneurs du cabinet).
 * Paires [ancien texte, nouveau texte] ; appliquées aux contenus encore identiques au texte par défaut.
 */
module.exports = [
  ['["Invisalign®","Diamond Provider"]', '["Invisalign® & Angel","Diamond Provider Invisalign®"]'],
  ['adulte 38 ans · traitement Invisalign', 'adulte 38 ans · traitement Invisalign® / Angel Aligner'],
  ['Bagues, Invisalign, enfant', 'Bagues, Invisalign, Angel, enfant'],
  ['Invisalign® — Aligneurs invisibles', 'Invisalign® & Angel Aligner — Aligneurs invisibles'],
  ['Cabinet : Invisalign® Diamond Provider', 'Cabinet : Invisalign® Diamond Provider · Angel Aligner'],
  ['enfant et adulte, Invisalign, contention', 'enfant et adulte, Invisalign et Angel Aligner, contention'],
  ['Invisalign® — traitement complet', 'Invisalign® / Angel Aligner — traitement complet'],
  ['alignement, Invisalign, correction', 'alignement, Invisalign et Angel Aligner, correction'],
  ['Invisalign ou bagues : comment choisir', 'Invisalign, Angel ou bagues : comment choisir'],
  ['Aligneurs Invisalign ou bagues orthodontiques', 'Aligneurs Invisalign, Angel Aligner ou bagues orthodontiques'],
  ['traitement Invisalign complet de 3 500', 'traitement complet par aligneurs Invisalign ou Angel Aligner de 3 500'],
];
