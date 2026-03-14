import readline from 'readline';
import { handleMessage } from './router.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log('LLM Intent Router CLI');
console.log('Type your message and press Enter. Type "exit" to quit.\n');

function ask() {
  rl.question('> ', async (input) => {
    const message = input.trim();
    if (!message || message.toLowerCase() === 'exit') {
      rl.close();
      return;
    }

    const { intentResult, finalResponse } = await handleMessage(message);

    console.log(`\nIntent: ${intentResult.intent} (confidence: ${intentResult.confidence.toFixed(2)})`);
    console.log(`Response:\n${finalResponse}\n`);

    ask();
  });
}

ask();
