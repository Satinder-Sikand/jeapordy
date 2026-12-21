import type { Category, GameConfig, Question, QuestionBank, Round } from '../types/game';
import { valuesForRound } from '../lib/scoring';

export const DEFAULT_CONFIG: GameConfig = {
  regularRounds: 2,
  categoriesPerRound: 6,
  questionsPerCategory: 5,
  includeFinal: true,
  includeDailyDouble: true,
  dailyDoublesPerRound: 1,
};

export function createEmptyBank(config: GameConfig = DEFAULT_CONFIG): QuestionBank {
  const rounds: Round[] = [];
  for (let r = 1; r <= config.regularRounds; r++) {
    const roundNumber = r as 1 | 2;
    const values = valuesForRound(roundNumber, config.questionsPerCategory);
    const categories: Category[] = [];
    for (let c = 0; c < config.categoriesPerRound; c++) {
      const questions: Question[] = values.map((value, qIdx) => ({
        id: `r${roundNumber}-c${c}-q${qIdx}`,
        value,
        question: '',
        answer: '',
        dailyDouble: config.includeDailyDouble && c === 0 && qIdx < config.dailyDoublesPerRound,
        used: false,
      }));
      categories.push({
        id: `r${roundNumber}-c${c}`,
        name: `Category ${c + 1}`,
        questions,
      });
    }
    rounds.push({ roundNumber, categories });
  }

  return {
    config: { ...config },
    rounds,
    finalJeopardy: config.includeFinal
      ? {
          id: 'final-1',
          category: 'Final Category',
          question: '',
          answer: '',
          used: false,
        }
      : null,
  };
}

/**
 * Resizes an existing QuestionBank to match a new GameConfig while preserving existing text.
 */
export function resizeBankToConfig(bank: QuestionBank, nextConfig: GameConfig): QuestionBank {
  const rounds: Round[] = [];
  for (let r = 1; r <= nextConfig.regularRounds; r++) {
    const roundNumber = r as 1 | 2;
    const existingRound = bank.rounds.find((rd) => rd.roundNumber === roundNumber);
    const values = valuesForRound(roundNumber, nextConfig.questionsPerCategory);
    const categories: Category[] = [];

    for (let c = 0; c < nextConfig.categoriesPerRound; c++) {
      const existingCat = existingRound?.categories[c];
      const questions: Question[] = values.map((value, qIdx) => {
        const existingQ = existingCat?.questions[qIdx];
        if (existingQ) {
          return {
            ...existingQ,
            value,
          };
        }
        return {
          id: `r${roundNumber}-c${c}-q${qIdx}`,
          value,
          question: '',
          answer: '',
          dailyDouble: false,
          used: false,
        };
      });

      categories.push({
        id: existingCat?.id ?? `r${roundNumber}-c${c}`,
        name: existingCat?.name ?? `Category ${c + 1}`,
        questions,
      });
    }
    rounds.push({ roundNumber, categories });
  }

  // Ensure DD count matches if enabled
  if (!nextConfig.includeDailyDouble) {
    rounds.forEach((rd) =>
      rd.categories.forEach((cat) =>
        cat.questions.forEach((q) => {
          q.dailyDouble = false;
        }),
      ),
    );
  }

  return {
    config: { ...nextConfig },
    rounds,
    finalJeopardy: nextConfig.includeFinal
      ? bank.finalJeopardy ?? {
          id: 'final-1',
          category: 'Final Category',
          question: '',
          answer: '',
          used: false,
        }
      : null,
  };
}

export function createSampleBank(): QuestionBank {
  const r1Data: Array<{ name: string; items: Array<[string, string]> }> = [
    {
      name: 'World Capitals',
      items: [
        ['This city is the capital of France.', 'What is Paris?'],
        ['Known as the "Eternal City," it is the capital of Italy.', 'What is Rome?'],
        ['This city serves as the capital of Japan.', 'What is Tokyo?'],
        ['It is the capital of Australia, located between Sydney and Melbourne.', 'What is Canberra?'],
        ['This high-altitude city is the seat of government of Bolivia.', 'What is La Paz?'],
      ],
    },
    {
      name: 'Science 101',
      items: [
        ['This planet is known as the Red Planet.', 'What is Mars?'],
        ['H2O is the chemical formula for this compound.', 'What is water?'],
        ['This gas makes up about 78% of Earth’s atmosphere.', 'What is nitrogen?'],
        ['The powerhouse of the cell.', 'What is the mitochondrion?'],
        ['This element has the chemical symbol W.', 'What is tungsten?'],
      ],
    },
    {
      name: 'Movie Classics',
      items: [
        ['This 1994 Pixar hit features toys named Woody and Buzz Lightyear.', 'What is Toy Story?'],
        ['Steven Spielberg directed this 1975 thriller about a great white shark.', 'What is Jaws?'],
        ['In The Matrix, Neo takes this color pill to learn the truth.', 'What is the red pill?'],
        ['This 1993 film features a cloned dinosaur theme park.', 'What is Jurassic Park?'],
        ['This director won Best Picture for Parasite in 2020.', 'Who is Bong Joon-ho?'],
      ],
    },
    {
      name: 'Tech & Code',
      items: [
        ['HTML stands for HyperText Markup Language, and CSS stands for this.', 'What is Cascading Style Sheets?'],
        ['This version control system was created by Linus Torvalds in 2005.', 'What is Git?'],
        ['This data format uses curly braces, key-value pairs, and arrays.', 'What is JSON?'],
        ['HTTP status code 404 means this.', 'What is Not Found?'],
        ['Big-O notation for binary search on a sorted array.', 'What is O(log n)?'],
      ],
    },
    {
      name: 'Food & Drink',
      items: [
        ['This Italian dish starts with dough, tomato sauce, and mozzarella.', 'What is pizza?'],
        ['Guacamole is primarily made from this green fruit.', 'What is avocado?'],
        ['This Japanese soup is typically made with dashi stock and soybean paste.', 'What is miso soup?'],
        ['Saffron threads come from the flower of this plant.', 'What is crocus?'],
        ['This French sauce is made from clarified butter, egg yolk, and lemon juice.', 'What is hollandaise?'],
      ],
    },
    {
      name: 'Sports Trivia',
      items: [
        ['A game of basketball starts with this jump at center court.', 'What is tip-off?'],
        ['In tennis, a score of zero is called this.', 'What is love?'],
        ['The Olympics are held every this many years for each season.', 'What is four years?'],
        ['This boxer was nicknamed "The Greatest."', 'Who is Muhammad Ali?'],
        ['The Stanley Cup is awarded in this professional sports league.', 'What is the NHL?'],
      ],
    },
  ];

  const r2Data: Array<{ name: string; items: Array<[string, string]> }> = [
    {
      name: 'Ancient History',
      items: [
        ['This river sustained ancient Egyptian civilization.', 'What is the Nile?'],
        ['The Great Wall was built primarily to protect this country.', 'What is China?'],
        ['This city was buried by Mount Vesuvius in 79 AD.', 'What is Pompeii?'],
        ['This Macedonian king conquered most of the known world by age 30.', 'Who is Alexander the Great?'],
        ['The Rosetta Stone helped scholars decipher this script.', 'What are Egyptian hieroglyphs?'],
      ],
    },
    {
      name: 'Literature',
      items: [
        ['This author wrote Romeo and Juliet and Hamlet.', 'Who is William Shakespeare?'],
        ['This dystopian novel by George Orwell is set in the year 1984.', 'What is 1984?'],
        ['The white whale chased by Captain Ahab.', 'What is Moby-Dick?'],
        ['She wrote Pride and Prejudice in 1813.', 'Who is Jane Austen?'],
        ['This epic poem by Homer chronicles Odysseus’s journey home.', 'What is The Odyssey?'],
      ],
    },
    {
      name: 'Music Theory',
      items: [
        ['A standard piano keyboard has this many keys.', 'What is 88?'],
        ['The speed or pace of a piece of music.', 'What is tempo?'],
        ['This clef is also known as the G clef.', 'What is the treble clef?'],
        ['Three notes played together form this chord type.', 'What is a triad?'],
        ['The distance between two notes with the same letter name, one higher.', 'What is an octave?'],
      ],
    },
    {
      name: 'Space & Cosmos',
      items: [
        ['The closest star to Earth after the Sun.', 'What is Proxima Centauri?'],
        ['Our galaxy is known by this dairy-themed name.', 'What is the Milky Way?'],
        ['This planet has the most prominent ring system.', 'What is Saturn?'],
        ['The boundary around a black hole beyond which light cannot escape.', 'What is the event horizon?'],
        ['This telescope launched in December 2021 to observe deep infrared light.', 'What is the James Webb Space Telescope?'],
      ],
    },
    {
      name: 'Geography',
      items: [
        ['The largest desert on Earth, located in northern Africa (non-polar).', 'What is the Sahara?'],
        ['The longest river in South America.', 'What is the Amazon?'],
        ['This mountain range separates Europe from Asia.', 'What are the Ural Mountains?'],
        ['The smallest country in the world by land area.', 'What is Vatican City?'],
        ['This strait separates Spain from Morocco.', 'What is the Strait of Gibraltar?'],
      ],
    },
    {
      name: 'Wordplay',
      items: [
        ['A word that reads the same forward and backward.', 'What is a palindrome?'],
        ['A word formed by rearranging the letters of another word.', 'What is an anagram?'],
        ['This punctuation mark joins two independent clauses without a conjunction.', 'What is a semicolon?'],
        ['"Jumbo shrimp" is an example of this figure of speech.', 'What is an oxymoron?'],
        ['A single word that carries the name of its origin, like "sandwich."', 'What is an eponym?'],
      ],
    },
  ];

  const buildRound = (
    roundNumber: 1 | 2,
    data: Array<{ name: string; items: Array<[string, string]> }>,
    ddCoord: [number, number],
  ): Round => {
    const values = valuesForRound(roundNumber, 5);
    return {
      roundNumber,
      categories: data.map((cat, cIdx) => ({
        id: `r${roundNumber}-c${cIdx}`,
        name: cat.name,
        questions: cat.items.map(([question, answer], qIdx) => ({
          id: `r${roundNumber}-c${cIdx}-q${qIdx}`,
          value: values[qIdx],
          question,
          answer,
          dailyDouble: cIdx === ddCoord[0] && qIdx === ddCoord[1],
          used: false,
        })),
      })),
    };
  };

  return {
    config: { ...DEFAULT_CONFIG },
    rounds: [buildRound(1, r1Data, [1, 3]), buildRound(2, r2Data, [3, 2])],
    finalJeopardy: {
      id: 'final-1',
      category: 'Inventions',
      question:
        'In 1968, Douglas Engelbart demonstrated this handheld computer pointing device, famously called the "Mother of All Demos."',
      answer: 'What is the computer mouse?',
      used: false,
    },
  };
}
