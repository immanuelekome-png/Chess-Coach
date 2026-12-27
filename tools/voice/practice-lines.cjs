// Game Review practice text is built around moves from the learner's own game, so it has no clip as a whole.
// The voice plays these fixed sentences from inside it instead (voice.js clipsFor). A regression checks each is still in index.html.
const PRACTICE_LINES=[
 'Practice your own game.','You are White.','You are Black.',
 'What could your opponent do after that move?','Look for checks, captures and threats.','Play a better move before seeing the answer.',
 'Find an improvement.','Sound alternatives are accepted; a clear improvement may still need work.',
 'Continue from your improved position.','Recheck the opponent’s threats before following your plan.',
 'Predict the engine reply to your original move, then play your improvement.','You predicted the reply.','Compare your prediction with the engine.',
 'Choose your next move.','Sound move.','Improvement found, but it still gives up evaluation.','Try again from this position.','Practice complete.',
 'Your first move improved the original mistake but still gave up evaluation; review its remaining weakness.',
 'You kept each accepted move within the practice tolerance of Stockfish’s best choice.',
 'Lesson: improve the original move, then recheck checks, captures and threats after every reply.'
];
module.exports={PRACTICE_LINES};
