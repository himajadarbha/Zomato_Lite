// Decides whether a review needs a person to check it before it goes live.
// Add or remove words freely. Only whole words match, so "class" is never caught.

const BLOCKED_WORDS = [
  // English
  'asshole', 'assholes', 'bastard', 'bastards', 'bitch', 'bitches', 'bullshit', 'cunt', 'dick', 'dickhead',
  'fuck', 'fucked', 'fucker', 'fuckers', 'fucking', 'motherfucker', 'prick', 'pussy', 'shit', 'shitty',
  'slut', 'sluts', 'whore', 'whores', 'wanker',
  // Common Hindi and Kannada abuse in English letters
  'bhenchod', 'behenchod', 'bhosdike', 'bhosadike', 'chutiya', 'chutiye', 'gaandu', 'gandu', 'harami',
  'haramkhor', 'kamina', 'kamine', 'madarchod', 'randi', 'bolimaga', 'bolimagane', 'sulemaga', 'sulemagane',
];

const words = new RegExp(`(?<![\\p{L}\\p{N}])(?:${BLOCKED_WORDS.join('|')})(?![\\p{L}\\p{N}])`, 'iu');

const link =
  /https?:\/\/|\bwww\.|\b[a-z0-9-]{2,}\.(?:com|net|org|io|info|biz|xyz|shop|online|site|ly|co\.in)\b/i;

export function needsCheck(...texts: (string | null)[]): boolean {
  return texts.some((text) => text !== null && (words.test(text) || link.test(text)));
}
