const crypto = require('crypto');

const CHALLENGE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const MAX_ATTEMPTS = 3;

// In-memory challenge store (single-instance).
// For multi-instance deployments, replace with Redis or a shared database table.
const challenges = new Map();

function hashAnswer(challengeId, answer) {
  return crypto
    .createHash('sha256')
    .update(`${challengeId}:${String(answer).trim()}`)
    .digest();
}

function pruneExpired() {
  const now = Date.now();
  for (const [id, entry] of challenges.entries()) {
    if (entry.expiresAt <= now || entry.used) {
      challenges.delete(id);
    }
  }
}

function generateChallenge() {
  pruneExpired();

  const ops = ['+', '-', '*'];
  const op = ops[crypto.randomInt(0, ops.length)];

  let a;
  let b;
  let answer;

  if (op === '+') {
    a = crypto.randomInt(1, 31);
    b = crypto.randomInt(1, 31);
    answer = a + b;
  } else if (op === '-') {
    a = crypto.randomInt(5, 35);
    b = crypto.randomInt(1, a + 1); // ensures non-negative result
    answer = a - b;
  } else {
    a = crypto.randomInt(2, 13);
    b = crypto.randomInt(2, 10);
    answer = a * b;
  }

  const challengeId = crypto.randomUUID();
  const expiresAt = Date.now() + CHALLENGE_TTL_MS;

  challenges.set(challengeId, {
    answerHash: hashAnswer(challengeId, answer),
    expiresAt,
    attempts: 0,
    used: false,
  });

  return {
    challengeId,
    question: `${a} ${op} ${b} = ?`,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  };
}

function verifyChallenge(challengeId, rawAnswer) {
  if (!challengeId || typeof challengeId !== 'string') {
    return { valid: false, error: 'Security verification failed. Please try again.' };
  }

  const trimmed = String(rawAnswer ?? '').trim();
  if (!/^-?\d+$/.test(trimmed)) {
    return { valid: false, error: 'Please enter a valid numeric answer.' };
  }

  const entry = challenges.get(challengeId);
  if (!entry || entry.used) {
    return { valid: false, error: 'Security challenge is invalid or already used. Please refresh.' };
  }

  if (Date.now() > entry.expiresAt) {
    challenges.delete(challengeId);
    return { valid: false, error: 'Security challenge expired. Please refresh and try again.' };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    challenges.delete(challengeId);
    return { valid: false, error: 'Too many incorrect CAPTCHA attempts. Please refresh.' };
  }

  const candidateHash = hashAnswer(challengeId, trimmed);
  const matches = crypto.timingSafeEqual(entry.answerHash, candidateHash);

  if (!matches) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) {
      entry.used = true;
      challenges.delete(challengeId);
      return { valid: false, error: 'Too many incorrect CAPTCHA attempts. Please refresh.' };
    }
    return { valid: false, error: 'Incorrect security answer. Please try again.' };
  }

  entry.used = true;
  challenges.delete(challengeId);
  return { valid: true };
}

function verifyCaptchaToken(token) {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Security verification failed. Please try again.' };
  }
  const sepIndex = token.indexOf(':');
  if (sepIndex <= 0) {
    return { valid: false, error: 'Security verification failed. Please try again.' };
  }
  const challengeId = token.slice(0, sepIndex);
  const answer = token.slice(sepIndex + 1);
  return verifyChallenge(challengeId, answer);
}

function _clearChallengesForTest() {
  challenges.clear();
}

module.exports = {
  generateChallenge,
  verifyChallenge,
  verifyCaptchaToken,
  _clearChallengesForTest,
};
