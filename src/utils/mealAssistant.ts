export interface FollowUpQuestion {
  question: string;
  options: { label: string; searchTerm: string; defaultGrams: number }[];
}

export function getFollowUpQuestions(mealName: string): FollowUpQuestion[] {
  const q = mealName.toLowerCase();
  const questions: FollowUpQuestion[] = [];

  if (/hähnchen|fleisch|steak|schnitzel|pfanne|gebraten|fisch|lachs|ei|rührei|kartoffel/.test(q)) {
    questions.push({
      question: 'Wurde Fett oder Öl zum Braten verwendet?',
      options: [
        { label: '+ 1 EL Olivenöl (12 g)', searchTerm: 'Olivenöl', defaultGrams: 12 },
        { label: '+ 1 EL Butter (15 g)', searchTerm: 'Butter', defaultGrams: 15 },
        { label: 'Ohne Fett / Heißluft', searchTerm: '', defaultGrams: 0 },
      ],
    });
  }

  if (/nudeln|pasta|spaghetti|reis|bowl/.test(q)) {
    questions.push({
      question: 'Welche Soße oder Beilage war dabei?',
      options: [
        { label: '+ Tomatensoße (100 g)', searchTerm: 'Tomatensoße', defaultGrams: 100 },
        { label: '+ Pesto (30 g)', searchTerm: 'Pesto', defaultGrams: 30 },
        { label: '+ Sahnesoße (100 g)', searchTerm: 'Sahnesoße', defaultGrams: 100 },
      ],
    });
  }

  if (/salat/.test(q)) {
    questions.push({
      question: 'Welches Dressing war auf dem Salat?',
      options: [
        { label: '+ Essig & Öl (15 g)', searchTerm: 'Olivenöl', defaultGrams: 15 },
        { label: '+ Joghurt-Dressing (40 g)', searchTerm: 'Joghurt Dressing', defaultGrams: 40 },
        { label: 'Ohne Dressing', searchTerm: '', defaultGrams: 0 },
      ],
    });
  }

  if (/quark|joghurt|milch|käse|frischkäse/.test(q)) {
    questions.push({
      question: 'Welche Fettstufe hast du genommen?',
      options: [
        { label: 'Magerstufe / Fettarm', searchTerm: `${mealName} fettarm`, defaultGrams: 200 },
        { label: 'Normale Fettstufe', searchTerm: mealName, defaultGrams: 200 },
      ],
    });
  }

  return questions;
}
