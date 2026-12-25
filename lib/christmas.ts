export type Language = "fr" | "en";
export type Relationship = "friend" | "family" | "colleague" | "partner";
type Localized = Record<Language, string>;

export interface ChristmasConfig {
  recipientName: string;
  senderName: string;
  recipientPhoto: string | null;
  recipientPhotos?: string[];
  memories: { src: string; alt: Localized }[];
  personalMessage: string | null;
  wishes: { color: string; label: Localized; text: Localized }[];
  relationshipType: Relationship;
  language: Language;
  backgroundMusic: { src: string; chapters?: number[] } | null;
  soundEffects: string | null;
  finalAudio?: string | null;
  theme: { night: string; gold: string; ivory: string; burgundy: string; fir: string };
  finalMessage: string | null;
}

export const christmas: ChristmasConfig = {
  recipientName: "Camille",
  senderName: "Jules",
  recipientPhoto: null,
  memories: [],
  personalMessage: null,
  wishes: [
    { color: "#d4af65", label: { fr: "Or", en: "Gold" }, text: { fr: "Que tes rêves prennent vie.", en: "May your dreams come to life." } },
    { color: "#a23c51", label: { fr: "Rouge", en: "Red" }, text: { fr: "Que ton cœur soit rempli de joie.", en: "May your heart be filled with joy." } },
    { color: "#f5ecd9", label: { fr: "Ivoire", en: "Ivory" }, text: { fr: "Que la paix accompagne chacun de tes pas.", en: "May peace be with you wherever you go." } },
    { color: "#4c8c73", label: { fr: "Vert", en: "Green" }, text: { fr: "Que de nouvelles opportunités croisent ton chemin.", en: "May new opportunities cross your path." } },
  ],
  relationshipType: "friend",
  language: "fr",
  backgroundMusic: { src: "/audio/christmas-score.m4a", chapters: [0, 9, 20, 31, 42, 53, 63, 72, 86] },
  soundEffects: "/audio/christmas-effects.m4a",
  finalAudio: "/audio/christmas-finale.m4a",
  theme: { night: "#0A131C", gold: "#BBAF91", ivory: "#F0F1E7", burgundy: "#731E30", fir: "#173E32" },
  finalMessage: null,
};

export const art = ["", "forest", "village", "sky", "forest", "forest", "letter"];
export const artwork = (scene: number, small = false) => `/art/${art[scene]}${small ? "-small" : ""}.webp`;

export function storyCopy(config: ChristmasConfig) {
  const name = config.recipientName;
  if (config.language === "en") {
    return {
      chapters: ["The Prelude", "The Mysterious Gift", "The Sleeping Village", "A Star for You", "The Wishing Tree", "The Finest Gift", "The Christmas Letter", "The Finale"],
      prelude: "A little surprise awaits you…", start: "Follow the thread",
      showText: "Show the full text", continueSky: "Look up", continueTree: "Find the wish tree", continueGift: "Find the next gift",
      soundOn: "Sound on", soundOff: "Sound off",
      gift: "Somewhere, among the billions of people on Earth, someone thought of you today.",
      yes: `Yes, you, ${name}.`, giftClick: "Click the gift",
      village: "Sometimes a little light is all it takes to make the world more beautiful.",
      lanterns: ["Joy", "Peace", "Hope"], light: "Light the lantern", lanternHint: "Light the three lanterns",
      sky: "Among all these stars, one of them is waiting for you.", catch: "Catch the star",
      skyAfter: "Never forget that your presence can brighten someone’s day.",
      constellationName: `${name} written in stars`,
      tree: "What if we made a few wishes for the days ahead?", treeHint: "Drag an ornament onto the tree or tap it",
      hang: "Hang the ornament", giftAgain: "But the finest gifts in life aren’t always found under a tree…",
      openGift: "Open the gift", portrait: "Some people are gifts simply by being themselves.",
      discoverLetter: "Read the Christmas letter", breakSeal: "Break the wax seal", for: "For",
      letterHint: "Take your time.", read: "Finish the letter", merry: "Merry Christmas", finaleWish: "I wish you a merry Christmas.",
      final: "May the magic of Christmas stay with you today and far beyond.",
      signatures: { friend: "With all my friendship", family: "With all my love", colleague: "Warmest wishes", partner: "With all my love" },
      replay: "Relive the magic",
      photo: `Portrait of ${name}`,
      message: [
        `Dear ${name},`,
        "This Christmas, I wanted to take a moment to wish you all the best.",
        "May joy fill your days, peace find a home in your heart, and hope always stay with you.",
        "May the difficult times give way to new possibilities, and may the best chapters of your story still be unwritten.",
        "Thank you for being exactly who you are.",
      ],
    };
  }

  return {
    chapters: ["Le prélude", "Le cadeau mystérieux", "Le village endormi", "Une étoile pour toi", "L’arbre des souhaits", "Le plus beau des cadeaux", "La lettre de Noël", "Le grand final"],
    prelude: "Une petite surprise t’attend…", start: "Suivre le fil",
    showText: "Afficher tout le texte", continueSky: "Lever les yeux", continueTree: "Rejoindre le sapin", continueGift: "Découvrir le prochain cadeau",
    soundOn: "Son activé", soundOff: "Son désactivé",
    gift: "Quelque part, parmi les milliards de personnes sur cette Terre, quelqu’un a pensé à toi aujourd’hui.",
    yes: `Oui, toi, ${name}.`, giftClick: "Clique sur le cadeau",
    village: "Parfois, il suffit d’un peu de lumière pour rendre le monde plus beau.",
    lanterns: ["Joie", "Paix", "Espérance"], light: "Allumer la lanterne", lanternHint: "Allume les trois lanternes",
    sky: "Parmi toutes ces étoiles, il y en a une qui t’attend.", catch: "Attraper l’étoile",
    skyAfter: "N’oublie jamais que ta présence peut illuminer la journée de quelqu’un.",
    constellationName: `${name} écrit en étoiles`,
    tree: "Et si l’on préparait quelques souhaits pour les jours à venir ?", treeHint: "Glisse une boule sur le sapin ou touche-la",
    hang: "Accrocher la boule", giftAgain: "Mais les plus beaux cadeaux de la vie ne se trouvent pas toujours sous un sapin…",
    openGift: "Ouvrir le cadeau", portrait: "Certaines personnes sont, à elles seules, de véritables cadeaux.",
    discoverLetter: "Lire la lettre de Noël", breakSeal: "Briser le cachet de cire", for: "Pour",
    letterHint: "Prends ton temps.", read: "Terminer la lettre", merry: "Joyeux Noël", finaleWish: "Je vous souhaite un joyeux Noël.",
    final: "Que la magie de Noël t’accompagne aujourd’hui et bien au-delà.",
    signatures: { friend: "Avec toute mon amitié", family: "Avec toute mon affection", colleague: "Avec mes meilleurs vœux", partner: "Avec tout mon amour" },
    replay: "Revivre la magie",
    photo: `Portrait de ${name}`,
    message: [
      `À toi, ${name},`,
      "En cette période de Noël, je voulais simplement prendre un instant pour te souhaiter le meilleur.",
      "Que la joie remplisse tes journées, que la paix habite ton cœur et que l’espérance ne te quitte jamais.",
      "Que les moments difficiles laissent place à de nouvelles possibilités et que les plus beaux chapitres de ton histoire soient encore à écrire.",
      "Merci d’être cette personne unique que tu es.",
    ],
  };
}
