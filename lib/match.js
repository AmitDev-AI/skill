// Pure matching logic, kept separate so it is easy to read and test.

function skillMap(list) {
  const map = new Map();
  for (const name of list) map.set(name.toLowerCase(), name);
  return map;
}

function intersect(mine, theirs) {
  const result = [];
  for (const [key, display] of theirs) {
    if (mine.has(key)) result.push(display);
  }
  return result.sort((a, b) => a.localeCompare(b));
}

/**
 * Score a possible swap:
 *  +10 per skill they teach that I want to learn
 *  +10 per skill I teach that they want to learn
 *  +15 bonus when both directions match ("Perfect swap")
 */
function scoreMatch(mine, theirs) {
  const myTeach = skillMap(mine.teach);
  const myLearn = skillMap(mine.learn);
  const theirTeach = skillMap(theirs.teach);
  const theirLearn = skillMap(theirs.learn);

  const theyTeachYouWant = intersect(myLearn, theirTeach);
  const youTeachTheyWant = intersect(myTeach, theirLearn);

  const score = theyTeachYouWant.length * 10 + youTeachTheyWant.length * 10;
  const perfect = theyTeachYouWant.length > 0 && youTeachTheyWant.length > 0;
  const totalScore = score + (perfect ? 15 : 0);

  let explanation;
  if (perfect) {
    explanation = `They teach ${theyTeachYouWant.join(', ')} — and you teach ${youTeachTheyWant.join(', ')}.`;
  } else if (theyTeachYouWant.length) {
    explanation = `They teach ${theyTeachYouWant.join(', ')}, which you want to learn.`;
  } else {
    explanation = `You teach ${youTeachTheyWant.join(', ')}, which they want to learn.`;
  }

  return {
    score: totalScore,
    perfect,
    label: perfect ? 'Perfect swap' : 'One-way match',
    explanation,
    theyTeachYouWant,
    youTeachTheyWant,
  };
}

module.exports = { scoreMatch };
